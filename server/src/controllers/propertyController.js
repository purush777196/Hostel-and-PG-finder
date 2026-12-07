import mongoose from 'mongoose';
import Property from '../models/Property.js';
import {
  uploadToCloudinary,
  deleteFromCloudinary,
  MAX_PROPERTY_IMAGES,
} from '../services/uploadService.js';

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
      throw createHttpError('Room bed counts must be valid non-negative numbers (totalBeds >= 1).', 400);
    }
    if (room.availableBeds > room.totalBeds) {
      throw createHttpError(
        `Available beds (${room.availableBeds}) cannot exceed total beds (${room.totalBeds}) for ${room.sharingType || 'room'}.`,
        400
      );
    }
  }
};

/**
 * POST /api/properties
 * Create a new PG / Hostel listing owned by req.user.id
 */
export const createProperty = async (req, res, next) => {
  const uploadedImages = [];

  try {
    const payload = normalizePropertyPayload(req.body);

    if (!payload.name || !payload.description || !payload.genderType || !payload.location) {
      throw createHttpError(
        'Missing required fields: name, description, genderType, and location are required.',
        400
      );
    }

    validateRooms(payload.rooms);

    if (Array.isArray(req.files) && req.files.length > 0) {
      for (const file of req.files) {
        const uploaded = await uploadToCloudinary(file.buffer);
        uploadedImages.push(uploaded);
      }
    }

    const property = await Property.create({
      ...payload,
      ownerId: req.user.id,
      images: uploadedImages,
    });

    return res.status(201).json({
      success: true,
      message: 'Property created successfully.',
      data: property,
    });
  } catch (error) {
    // Clean up any images uploaded before a validation/save failure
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
    if (updates.rooms !== undefined) {
      validateRooms(updates.rooms);
    }

    // Determine which existing images to keep vs remove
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
      const keptUrls = new Set(Array.isArray(kept) ? kept.map((img) => img.url) : []);
      currentImages = currentImages.filter((img) => {
        const shouldKeep = keptUrls.has(img.url);
        if (!shouldKeep && img.publicId) {
          imagesToDelete.push(img.publicId);
        }
        return shouldKeep;
      });
    }

    const incomingCount = Array.isArray(req.files) ? req.files.length : 0;
    if (currentImages.length + incomingCount > MAX_PROPERTY_IMAGES) {
      throw createHttpError(`A property can have at most ${MAX_PROPERTY_IMAGES} images.`, 400);
    }

    if (incomingCount > 0) {
      for (const file of req.files) {
        const uploaded = await uploadToCloudinary(file.buffer);
        newlyUploaded.push(uploaded);
      }
    }

    const updatableFields = [
      'name',
      'description',
      'genderType',
      'location',
      'rooms',
      'amenities',
      'houseRules',
    ];
    for (const field of updatableFields) {
      if (updates[field] !== undefined) {
        property[field] = updates[field];
      }
    }

    property.images = [...currentImages, ...newlyUploaded];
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
 * DELETE /api/properties/:id
 * Delete a property and clean up its Cloudinary images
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

    const publicIds = (property.images || []).map((img) => img.publicId).filter(Boolean);
    if (publicIds.length > 0) {
      await Promise.allSettled(publicIds.map((publicId) => deleteFromCloudinary(publicId)));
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
