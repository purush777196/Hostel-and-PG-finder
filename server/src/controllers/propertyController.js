import mongoose from 'mongoose';
import Property from '../models/Property.js';
import {
  uploadToCloudinary,
  deleteFromCloudinary,
  MAX_PROPERTY_IMAGES,
} from '../services/uploadService.js';

const VALID_STATUSES = ['draft', 'active', 'paused'];
const VALID_DOC_TYPES = ['ownership_proof', 'id_proof', 'electricity_bill', 'other'];

/**
 * Parses a field that may arrive as a JSON-encoded string (e.g. via FormData)
 * or already as a structured JS value (e.g. via application/json).
 */
const parseStructuredField = (value) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed) return value;
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return value;
    }
  }
  return value;
};

const createHttpError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const normalizePropertyPayload = (body) => {
  const payload = {};

  if (body.status !== undefined) payload.status = body.status;
  if (body.name !== undefined) payload.name = body.name;
  if (body.description !== undefined) payload.description = body.description;
  if (body.genderType !== undefined) payload.genderType = body.genderType;

  if (body.location !== undefined) {
    payload.location = parseStructuredField(body.location);
  }
  if (body.rooms !== undefined) {
    const parsedRooms = parseStructuredField(body.rooms);
    payload.rooms = Array.isArray(parsedRooms)
      ? parsedRooms.map((room) => ({
          ...room,
          monthlyRent: Number(room.monthlyRent),
          securityDeposit: Number(room.securityDeposit ?? 0),
          totalBeds: Number(room.totalBeds),
          availableBeds: Number(room.availableBeds),
        }))
      : parsedRooms;
  }
  if (body.amenities !== undefined) {
    const parsed = parseStructuredField(body.amenities);
    payload.amenities = Array.isArray(parsed) ? parsed : [];
  }
  if (body.houseRules !== undefined) {
    const parsed = parseStructuredField(body.houseRules);
    payload.houseRules = Array.isArray(parsed) ? parsed : [];
  }
  if (body.foodMenu !== undefined) {
    const parsed = parseStructuredField(body.foodMenu);
    payload.foodMenu = Array.isArray(parsed) ? parsed : [];
  }
  if (body.nearbyLandmarks !== undefined) {
    const parsed = parseStructuredField(body.nearbyLandmarks);
    payload.nearbyLandmarks = Array.isArray(parsed)
      ? parsed.map((landmark) => ({
          ...landmark,
          distanceKm: Number(landmark.distanceKm),
        }))
      : [];
  }

  return payload;
};

const validateRooms = (rooms) => {
  if (!Array.isArray(rooms) || rooms.length === 0) {
    throw createHttpError('At least one room configuration is required.', 400);
  }
  for (const room of rooms) {
    if (
      !Number.isFinite(room.totalBeds) ||
      room.totalBeds < 1 ||
      !Number.isFinite(room.availableBeds) ||
      room.availableBeds < 0
    ) {
      throw createHttpError(
        'Room bed counts must be valid non-negative numbers (totalBeds >= 1).',
        400
      );
    }
    if (room.availableBeds > room.totalBeds) {
      throw createHttpError(
        `Available beds (${room.availableBeds}) cannot exceed total beds (${room.totalBeds}) for ${room.sharingType || 'room'}.`,
        400
      );
    }
  }
};

const normalizeImagesCoverAndOrder = (images) => {
  if (!Array.isArray(images) || images.length === 0) return [];

  const sorted = [...images]
    .map((img, idx) => ({
      ...(typeof img.toObject === 'function' ? img.toObject() : img),
      isCover: Boolean(img.isCover),
      order: Number.isFinite(Number(img.order)) ? Number(img.order) : idx,
    }))
    .sort((a, b) => a.order - b.order);

  let foundCover = false;
  for (const img of sorted) {
    if (img.isCover && !foundCover) {
      foundCover = true;
    } else if (img.isCover && foundCover) {
      img.isCover = false;
    }
  }
  if (!foundCover) {
    sorted[0].isCover = true;
  }

  return sorted.map((img, idx) => ({ ...img, order: idx }));
};

/**
 * POST /api/properties
 * Create a new PG / Hostel listing owned by req.user.id
 */
export const createProperty = async (req, res, next) => {
  const uploadedImages = [];

  try {
    const payload = normalizePropertyPayload(req.body);
    const effectiveStatus = payload.status || 'active';

    if (!VALID_STATUSES.includes(effectiveStatus)) {
      throw createHttpError(`Invalid status "${effectiveStatus}".`, 400);
    }

    if (effectiveStatus === 'draft') {
      if (!payload.name || !String(payload.name).trim()) {
        throw createHttpError('Property name is required even when saving a draft.', 400);
      }
      if (Array.isArray(payload.rooms) && payload.rooms.length > 0) {
        validateRooms(payload.rooms);
      }
    } else {
      if (!payload.name || !payload.description || !payload.genderType || !payload.location) {
        throw createHttpError(
          'Missing required fields: name, description, genderType, and location are required.',
          400
        );
      }
      validateRooms(payload.rooms);
    }

    const imageMeta = parseStructuredField(req.body.imageMeta);
    const metaList = Array.isArray(imageMeta) ? imageMeta : [];

    if (Array.isArray(req.files) && req.files.length > 0) {
      for (let i = 0; i < req.files.length; i += 1) {
        const file = req.files[i];
        const uploaded = await uploadToCloudinary(file.buffer);
        const meta = metaList[i] || {};
        uploadedImages.push({
          ...uploaded,
          isCover: Boolean(meta.isCover),
          order: Number.isFinite(Number(meta.order)) ? Number(meta.order) : i,
        });
      }
    }

    const property = await Property.create({
      ...payload,
      status: effectiveStatus,
      ownerId: req.user.id,
      images: normalizeImagesCoverAndOrder(uploadedImages),
    });

    return res.status(201).json({
      success: true,
      message:
        effectiveStatus === 'draft'
          ? 'Property draft saved successfully.'
          : 'Property created successfully.',
      data: property,
    });
  } catch (error) {
    if (uploadedImages.length > 0) {
      await Promise.allSettled(uploadedImages.map((img) => deleteFromCloudinary(img.publicId)));
    }
    if (error.name === 'ValidationError') {
      error.statusCode = 400;
    }
    return next(error);
  }
};

/**
 * GET /api/properties/my-listings
 * Get all properties belonging to the authenticated owner
 */
export const getMyProperties = async (req, res, next) => {
  try {
    const properties = await Property.find({ ownerId: req.user.id }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: properties.length,
      data: properties,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/properties/analytics
 * Aggregate occupancy, status counts, and estimated monthly revenue for the owner
 */
export const getOwnerAnalytics = async (req, res, next) => {
  try {
    const properties = await Property.find({ ownerId: req.user.id }).sort({ createdAt: -1 });

    let activeListings = 0;
    let pausedListings = 0;
    let draftListings = 0;
    let totalBeds = 0;
    let occupiedBeds = 0;
    let estimatedMonthlyRevenue = 0;

    const propertyBreakdown = properties.map((prop) => {
      const propStatus = prop.status || 'active';
      if (propStatus === 'active') activeListings += 1;
      else if (propStatus === 'paused') pausedListings += 1;
      else if (propStatus === 'draft') draftListings += 1;

      let propTotalBeds = 0;
      let propAvailableBeds = 0;
      let propOccupiedBeds = 0;
      let propRevenue = 0;

      for (const room of prop.rooms || []) {
        const roomTotal = Number(room.totalBeds || 0);
        const roomAvailable = Number(room.availableBeds || 0);
        const roomOccupied = Math.max(0, roomTotal - roomAvailable);
        const rent = Number(room.monthlyRent || 0);

        propTotalBeds += roomTotal;
        propAvailableBeds += roomAvailable;
        propOccupiedBeds += roomOccupied;
        propRevenue += roomOccupied * rent;
      }

      totalBeds += propTotalBeds;
      occupiedBeds += propOccupiedBeds;
      estimatedMonthlyRevenue += propRevenue;

      return {
        _id: prop._id,
        name: prop.name,
        status: propStatus,
        isApproved: Boolean(prop.isApproved),
        totalBeds: propTotalBeds,
        availableBeds: propAvailableBeds,
        occupiedBeds: propOccupiedBeds,
        occupancyRate:
          propTotalBeds > 0 ? Number(((propOccupiedBeds / propTotalBeds) * 100).toFixed(1)) : 0,
        estimatedMonthlyRevenue: propRevenue,
      };
    });

    const occupancyRate =
      totalBeds > 0 ? Number(((occupiedBeds / totalBeds) * 100).toFixed(1)) : 0;

    return res.status(200).json({
      success: true,
      data: {
        totalProperties: properties.length,
        activeListings,
        pausedListings,
        draftListings,
        totalBeds,
        occupiedBeds,
        occupancyRate,
        estimatedMonthlyRevenue,
        properties: propertyBreakdown,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/properties/:id
 * Get a single property by ID
 */
export const getPropertyById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw createHttpError('Property not found.', 404);
    }

    const property = await Property.findById(id);
    if (!property) {
      throw createHttpError('Property not found.', 404);
    }

    return res.status(200).json({
      success: true,
      data: property,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/properties/:id
 * Update a property owned by req.user.id, handling added/removed images
 */
export const updateProperty = async (req, res, next) => {
  const newlyUploaded = [];

  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw createHttpError('Property not found.', 404);
    }

    const property = await Property.findById(id);
    if (!property) {
      throw createHttpError('Property not found.', 404);
    }

    if (property.ownerId.toString() !== req.user.id) {
      throw createHttpError('Forbidden: You do not own this property.', 403);
    }

    const updates = normalizePropertyPayload(req.body);
    const effectiveStatus = updates.status || property.status || 'active';

    if (updates.rooms !== undefined) {
      if (effectiveStatus === 'draft' && Array.isArray(updates.rooms) && updates.rooms.length === 0) {
        // Drafts may clear/omit rooms
      } else {
        validateRooms(updates.rooms);
      }
    }

    // Determine which existing images to keep vs remove (and update isCover/order)
    let currentImages = [...(property.images || [])];
    const imagesToDelete = [];

    if (req.body.removedImageIds !== undefined) {
      const removedIds = parseStructuredField(req.body.removedImageIds);
      const removedSet = new Set(Array.isArray(removedIds) ? removedIds.map(String) : []);
      currentImages = currentImages.filter((img) => {
        const match =
          (img.publicId && removedSet.has(img.publicId)) ||
          (img._id && removedSet.has(img._id.toString()));
        if (match && img.publicId) {
          imagesToDelete.push(img.publicId);
        }
        return !match;
      });
    } else if (req.body.existingImages !== undefined) {
      const kept = parseStructuredField(req.body.existingImages);
      const keptList = Array.isArray(kept) ? kept : [];
      const keptMap = new Map(keptList.map((img, idx) => [img.url, { ...img, fallbackOrder: idx }]));

      currentImages = currentImages
        .filter((img) => {
          const shouldKeep = keptMap.has(img.url);
          if (!shouldKeep && img.publicId) {
            imagesToDelete.push(img.publicId);
          }
          return shouldKeep;
        })
        .map((img) => {
          const meta = keptMap.get(img.url);
          return {
            ...(typeof img.toObject === 'function' ? img.toObject() : img),
            isCover: meta.isCover !== undefined ? Boolean(meta.isCover) : Boolean(img.isCover),
            order: Number.isFinite(Number(meta.order)) ? Number(meta.order) : meta.fallbackOrder,
          };
        });
    }

    const uploadedFiles = Array.isArray(req.files) ? req.files : [];
    const incomingCount = uploadedFiles.length;
    if (currentImages.length + incomingCount > MAX_PROPERTY_IMAGES) {
      throw createHttpError(`A property can have at most ${MAX_PROPERTY_IMAGES} images.`, 400);
    }

    const imageMeta = parseStructuredField(req.body.imageMeta);
    const metaList = Array.isArray(imageMeta) ? imageMeta : [];

    if (incomingCount > 0) {
      for (let i = 0; i < uploadedFiles.length; i += 1) {
        const file = uploadedFiles[i];
        const uploaded = await uploadToCloudinary(file.buffer);
        const meta = metaList[i] || {};
        newlyUploaded.push({
          ...uploaded,
          isCover: Boolean(meta.isCover),
          order: Number.isFinite(Number(meta.order))
            ? Number(meta.order)
            : currentImages.length + i,
        });
      }
    }

    const updatableFields = [
      'status',
      'name',
      'description',
      'genderType',
      'location',
      'rooms',
      'amenities',
      'houseRules',
      'foodMenu',
      'nearbyLandmarks',
    ];
    for (const field of updatableFields) {
      if (updates[field] !== undefined) {
        property[field] = updates[field];
      }
    }

    property.images = normalizeImagesCoverAndOrder([...currentImages, ...newlyUploaded]);
    await property.save();

    if (imagesToDelete.length > 0) {
      await Promise.allSettled(imagesToDelete.map((publicId) => deleteFromCloudinary(publicId)));
    }

    return res.status(200).json({
      success: true,
      message: 'Property updated successfully.',
      data: property,
    });
  } catch (error) {
    if (newlyUploaded.length > 0) {
      await Promise.allSettled(newlyUploaded.map((img) => deleteFromCloudinary(img.publicId)));
    }
    if (error.name === 'ValidationError') {
      error.statusCode = 400;
    }
    return next(error);
  }
};

/**
 * PATCH /api/properties/:id/status
 * Toggle property status between draft, active, and paused
 */
export const updatePropertyStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw createHttpError('Property not found.', 404);
    }

    const property = await Property.findById(id);
    if (!property) {
      throw createHttpError('Property not found.', 404);
    }

    if (property.ownerId.toString() !== req.user.id) {
      throw createHttpError('Forbidden: You do not own this property.', 403);
    }

    const { status } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      throw createHttpError(
        `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}.`,
        400
      );
    }

    property.status = status;
    await property.save();

    return res.status(200).json({
      success: true,
      message: `Property status updated to "${status}".`,
      data: property,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      error.statusCode = 400;
    }
    return next(error);
  }
};

/**
 * PATCH /api/properties/:id/beds
 * Quick update for availableBeds of a specific room type
 */
export const updateBedAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw createHttpError('Property not found.', 404);
    }

    const property = await Property.findById(id);
    if (!property) {
      throw createHttpError('Property not found.', 404);
    }

    if (property.ownerId.toString() !== req.user.id) {
      throw createHttpError('Forbidden: You do not own this property.', 403);
    }

    const { sharingType, roomId, availableBeds } = req.body;
    const parsedBeds = Number(availableBeds);

    if (!Number.isInteger(parsedBeds) || parsedBeds < 0) {
      throw createHttpError('availableBeds must be a non-negative integer.', 400);
    }

    const room = property.rooms.find(
      (r) =>
        (roomId && r._id && r._id.toString() === String(roomId)) ||
        (sharingType && r.sharingType === sharingType)
    );

    if (!room) {
      throw createHttpError('Specified room type not found in this property.', 404);
    }

    if (parsedBeds > room.totalBeds) {
      throw createHttpError(
        `availableBeds (${parsedBeds}) cannot exceed totalBeds (${room.totalBeds}).`,
        400
      );
    }

    room.availableBeds = parsedBeds;
    await property.save();

    return res.status(200).json({
      success: true,
      message: 'Bed availability updated successfully.',
      data: property,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      error.statusCode = 400;
    }
    return next(error);
  }
};

/**
 * POST /api/properties/:id/verification-docs
 * Upload ownership / ID / utility verification documents for a property
 */
export const addVerificationDocs = async (req, res, next) => {
  const uploadedDocs = [];

  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw createHttpError('Property not found.', 404);
    }

    const property = await Property.findById(id);
    if (!property) {
      throw createHttpError('Property not found.', 404);
    }

    if (property.ownerId.toString() !== req.user.id) {
      throw createHttpError('Forbidden: You do not own this property.', 403);
    }

    if (!Array.isArray(req.files) || req.files.length === 0) {
      throw createHttpError('Please upload at least one verification document.', 400);
    }

    const parsedDocTypes = parseStructuredField(req.body.docTypes);
    const defaultDocType = req.body.docType || 'other';

    for (let i = 0; i < req.files.length; i += 1) {
      const file = req.files[i];
      const docType = Array.isArray(parsedDocTypes)
        ? parsedDocTypes[i] || defaultDocType
        : defaultDocType;

      if (!VALID_DOC_TYPES.includes(docType)) {
        throw createHttpError(
          `Invalid docType "${docType}". Must be one of: ${VALID_DOC_TYPES.join(', ')}.`,
          400
        );
      }

      const uploaded = await uploadToCloudinary(
        file.buffer,
        'hostel-pg-finder/verification-docs',
        'auto'
      );
      uploadedDocs.push({
        docType,
        url: uploaded.url,
        publicId: uploaded.publicId,
        uploadedAt: new Date(),
      });
    }

    property.verificationDocs = [...(property.verificationDocs || []), ...uploadedDocs];
    await property.save();

    return res.status(201).json({
      success: true,
      message: 'Verification documents uploaded successfully.',
      data: property,
    });
  } catch (error) {
    if (uploadedDocs.length > 0) {
      await Promise.allSettled(
        uploadedDocs.map((doc) => deleteFromCloudinary(doc.publicId, 'auto'))
      );
    }
    if (error.name === 'ValidationError') {
      error.statusCode = 400;
    }
    return next(error);
  }
};

/**
 * DELETE /api/properties/:id/verification-docs/:docId
 * Remove a verification document from a property
 */
export const deleteVerificationDoc = async (req, res, next) => {
  try {
    const { id, docId } = req.params;
    if (!isValidObjectId(id)) {
      throw createHttpError('Property not found.', 404);
    }

    const property = await Property.findById(id);
    if (!property) {
      throw createHttpError('Property not found.', 404);
    }

    if (property.ownerId.toString() !== req.user.id) {
      throw createHttpError('Forbidden: You do not own this property.', 403);
    }

    const docIndex = (property.verificationDocs || []).findIndex(
      (doc) => doc._id && doc._id.toString() === String(docId)
    );

    if (docIndex === -1) {
      throw createHttpError('Verification document not found.', 404);
    }

    const [removedDoc] = property.verificationDocs.splice(docIndex, 1);
    await property.save();

    if (removedDoc?.publicId) {
      const resourceType = removedDoc.url?.toLowerCase().includes('.pdf') ? 'raw' : 'image';
      await deleteFromCloudinary(removedDoc.publicId, resourceType);
    }

    return res.status(200).json({
      success: true,
      message: 'Verification document deleted successfully.',
      data: property,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/properties/:id
 * Delete a property and clean up its Cloudinary images and verification docs
 */
export const deleteProperty = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw createHttpError('Property not found.', 404);
    }

    const property = await Property.findById(id);
    if (!property) {
      throw createHttpError('Property not found.', 404);
    }

    if (property.ownerId.toString() !== req.user.id) {
      throw createHttpError('Forbidden: You do not own this property.', 403);
    }

    const imageDeletes = (property.images || [])
      .map((img) => img.publicId)
      .filter(Boolean)
      .map((publicId) => deleteFromCloudinary(publicId, 'image'));

    const docDeletes = (property.verificationDocs || [])
      .filter((doc) => Boolean(doc.publicId))
      .map((doc) =>
        deleteFromCloudinary(
          doc.publicId,
          doc.url?.toLowerCase().includes('.pdf') ? 'raw' : 'image'
        )
      );

    if (imageDeletes.length + docDeletes.length > 0) {
      await Promise.allSettled([...imageDeletes, ...docDeletes]);
    }

    await property.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Property deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
};
