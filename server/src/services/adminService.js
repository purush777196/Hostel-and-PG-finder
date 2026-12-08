import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const getPropertyModel = () => {
  const Property = mongoose.models.Property;
  if (!Property) {
    throw createHttpError(
      503,
      'Property model is not registered yet. Waiting for Member 2 Property integration.'
    );
  }
  return Property;
};

/**
 * Retrieve paginated pending properties awaiting admin moderation.
 */
export const getPendingProperties = async (query = {}) => {
  const Property = getPropertyModel();
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));
  const sort = query.sort || '-createdAt';
  const skip = (page - 1) * limit;

  const filter = { status: 'pending' };
  let dbQuery = Property.find(filter)
    .select('name title address city images rent price ownerId owner status createdAt')
    .sort(sort)
    .skip(skip)
    .limit(limit);

  if (mongoose.models.User) {
    dbQuery = dbQuery.populate('ownerId', 'name email phone');
  }

  const [properties, totalPending] = await Promise.all([
    dbQuery.exec(),
    Property.countDocuments(filter),
  ]);

  return {
    properties,
    totalPending,
    pagination: {
      page,
      limit,
      total: totalPending,
      pages: Math.ceil(totalPending / limit) || 1,
    },
  };
};

/**
 * Approve a pending property listing.
 */
export const approveProperty = async (propertyId, adminId) => {
  if (!isValidObjectId(propertyId)) {
    throw createHttpError(400, 'Invalid property ID format');
  }

  const Property = getPropertyModel();
  const property = await Property.findById(propertyId);
  if (!property) {
    throw createHttpError(404, 'Property not found');
  }

  if (property.status !== 'pending') {
    throw createHttpError(400, `Property is already ${property.status}`);
  }

  const updated = await Property.findByIdAndUpdate(
    propertyId,
    {
      status: 'approved',
      isApproved: true,
      moderatedBy: adminId,
      approvedAt: new Date(),
    },
    { new: true }
  );

  return updated;
};

/**
 * Reject a pending property listing with a required reason.
 */
export const rejectProperty = async (propertyId, adminId, reason) => {
  if (!isValidObjectId(propertyId)) {
    throw createHttpError(400, 'Invalid property ID format');
  }

  if (typeof reason !== 'string' || reason.trim().length === 0) {
    throw createHttpError(400, 'Rejection reason is required');
  }

  const Property = getPropertyModel();
  const property = await Property.findById(propertyId);
  if (!property) {
    throw createHttpError(404, 'Property not found');
  }

  if (property.status !== 'pending') {
    throw createHttpError(400, `Property is already ${property.status}`);
  }

  const updated = await Property.findByIdAndUpdate(
    propertyId,
    {
      status: 'rejected',
      isApproved: false,
      rejectionReason: reason.trim(),
      moderatedBy: adminId,
      rejectedAt: new Date(),
    },
    { new: true }
  );

  return updated;
};

/**
 * Get admin dashboard summary statistics across available models.
 */
export const getDashboardStats = async () => {
  const [totalBookings, pendingBookings, totalReviews] = await Promise.all([
    Booking.countDocuments({}),
    Booking.countDocuments({ status: 'pending' }),
    Review.countDocuments({}),
  ]);

  const stats = {
    totalBookings,
    pendingBookings,
    totalReviews,
  };

  const Property = mongoose.models.Property;
  if (Property) {
    const [totalProperties, pendingProperties, approvedProperties, rejectedProperties] =
      await Promise.all([
        Property.countDocuments({}),
        Property.countDocuments({ status: 'pending' }),
        Property.countDocuments({ status: 'approved' }),
        Property.countDocuments({ status: 'rejected' }),
      ]);

    stats.totalProperties = totalProperties;
    stats.pendingProperties = pendingProperties;
    stats.approvedProperties = approvedProperties;
    stats.rejectedProperties = rejectedProperties;
  }

  return stats;
};
