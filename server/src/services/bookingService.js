import mongoose from 'mongoose';
import Booking from '../models/Booking.js';

const BOOKING_SORTS = new Map([
  ['-createdAt', { createdAt: -1 }],
  ['createdAt', { createdAt: 1 }],
  ['-preferredDate', { preferredDate: -1 }],
  ['preferredDate', { preferredDate: 1 }],
]);

const resolveBookingSort = (sort) =>
  BOOKING_SORTS.get(sort) || BOOKING_SORTS.get('-createdAt');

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
 * Create a new booking or visit request for an authenticated seeker.
 */
export const createBooking = async (seekerId, payload) => {
  const { propertyId, requestType, preferredDate, sharingType } = payload;

  if (!propertyId || !requestType || !preferredDate) {
    throw createHttpError(400, 'propertyId, requestType, and preferredDate are required');
  }

  if (!isValidObjectId(propertyId)) {
    throw createHttpError(400, 'Invalid propertyId format');
  }

  if (!['visit', 'booking'].includes(requestType)) {
    throw createHttpError(400, 'requestType must be either "visit" or "booking"');
  }

  const parsedDate = new Date(preferredDate);
  if (Number.isNaN(parsedDate.getTime())) {
    throw createHttpError(400, 'Invalid preferredDate format');
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  if (parsedDate < startOfToday) {
    throw createHttpError(400, 'preferredDate cannot be in the past');
  }

  if (sharingType !== undefined && ![1, 2, 3].includes(Number(sharingType))) {
    throw createHttpError(400, 'sharingType must be 1, 2, or 3');
  }

  const Property = getPropertyModel();
  const property = await Property.findById(propertyId);
  if (!property) {
    throw createHttpError(404, 'Property not found');
  }

  if (property.status && property.status !== 'approved') {
    throw createHttpError(400, 'Property is not approved for bookings or visits');
  }

  if (requestType === 'booking' && typeof property.availableBeds === 'number' && property.availableBeds <= 0) {
    throw createHttpError(409, 'No available beds remaining for this property');
  }

  const ownerId = property.ownerId || property.owner;
  if (!ownerId) {
    throw createHttpError(500, 'Property is missing an owner reference');
  }

  const booking = await Booking.create({
    seekerId,
    ownerId,
    propertyId,
    requestType,
    sharingType: sharingType !== undefined ? Number(sharingType) : undefined,
    preferredDate: parsedDate,
    status: 'pending',
  });

  return booking;
};

/**
 * Get paginated booking history for the logged-in seeker.
 */
export const getSeekerBookings = async (seekerId, query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));
  const sort = resolveBookingSort(query.sort);
  const skip = (page - 1) * limit;

  let dbQuery = Booking.find({ seekerId }).sort(sort).skip(skip).limit(limit);
  if (mongoose.models.Property) {
    dbQuery = dbQuery.populate('propertyId', 'title name address city rent availableBeds');
  }

  const [bookings, total] = await Promise.all([
    dbQuery.exec(),
    Booking.countDocuments({ seekerId }),
  ]);

  return {
    bookings,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  };
};

/**
 * Get paginated incoming booking/visit requests for the logged-in owner.
 */
export const getOwnerBookings = async (ownerId, query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));
  const sort = resolveBookingSort(query.sort);
  const skip = (page - 1) * limit;

  const filter = { ownerId };
  switch (query.status) {
    case 'pending':
      filter.status = 'pending';
      break;
    case 'confirmed':
      filter.status = 'confirmed';
      break;
    case 'rejected':
      filter.status = 'rejected';
      break;
    case 'cancelled':
      filter.status = 'cancelled';
      break;
    default:
      if (query.status) {
        throw createHttpError(400, 'Invalid status filter');
      }
  }

  let dbQuery = Booking.find(filter).sort(sort).skip(skip).limit(limit);
  if (mongoose.models.Property) {
    dbQuery = dbQuery.populate('propertyId', 'title name address city availableBeds');
  }
  if (mongoose.models.User) {
    dbQuery = dbQuery.populate('seekerId', 'name email phone');
  }

  const [bookings, total] = await Promise.all([
    dbQuery.exec(),
    Booking.countDocuments(filter),
  ]);

  return {
    bookings,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  };
};

/**
 * Update booking status (Owner: confirm/reject; Seeker: cancel).
 * Uses atomic conditional updates to prevent overselling and duplicate bed allocation.
 */
export const updateBookingStatus = async (bookingId, user, requestedStatus) => {
  if (!isValidObjectId(bookingId)) {
    throw createHttpError(400, 'Invalid booking ID format');
  }

  let nextStatus;
  switch (requestedStatus) {
    case 'confirmed':
      nextStatus = 'confirmed';
      break;
    case 'rejected':
      nextStatus = 'rejected';
      break;
    case 'cancelled':
      nextStatus = 'cancelled';
      break;
    default:
      throw createHttpError(400, 'Status must be confirmed, rejected, or cancelled');
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw createHttpError(404, 'Booking not found');
  }

  const userId = String(user._id || user.id);
  const isOwner = String(booking.ownerId) === userId && user.role === 'owner';
  const isSeeker = String(booking.seekerId) === userId && user.role === 'seeker';

  if (!isOwner && !isSeeker) {
    throw createHttpError(403, 'You are not authorized to update this booking');
  }

  if (isOwner && !['confirmed', 'rejected'].includes(nextStatus)) {
    throw createHttpError(403, 'Owners can only confirm or reject bookings');
  }

  if (isSeeker && nextStatus !== 'cancelled') {
    throw createHttpError(403, 'Seekers can only cancel their own bookings');
  }

  if (booking.status !== 'pending') {
    throw createHttpError(400, `Cannot change status from "${booking.status}" to "${nextStatus}"`);
  }

  // Atomically claim the pending booking first to prevent duplicate concurrent transitions
  const updatedBooking = await Booking.findOneAndUpdate(
    { _id: bookingId, status: 'pending' },
    { status: nextStatus },
    { new: true }
  );

  if (!updatedBooking) {
    throw createHttpError(409, 'Booking status was already updated by another request');
  }

  // Decrement availableBeds atomically only when confirming a bed booking (not a visit)
  if (nextStatus === 'confirmed' && booking.requestType === 'booking') {
    const Property = getPropertyModel();
    const updatedProperty = await Property.findOneAndUpdate(
      { _id: booking.propertyId, availableBeds: { $gt: 0 } },
      { $inc: { availableBeds: -1 } },
      { new: true }
    );

    if (!updatedProperty) {
      // Roll back booking status if no beds are left
      await Booking.findByIdAndUpdate(bookingId, { status: 'pending' });
      throw createHttpError(409, 'No available beds remaining for this property');
    }
  }

  return updatedBooking;
};
