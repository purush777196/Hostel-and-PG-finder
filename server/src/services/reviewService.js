import mongoose from 'mongoose';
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

const validateReviewInput = ({ rating, comment }, { partial = false } = {}) => {
  if (!partial || rating !== undefined) {
    const numRating = Number(rating);
    if (rating === undefined || Number.isNaN(numRating) || numRating < 1 || numRating > 5) {
      throw createHttpError(400, 'Rating must be a number between 1 and 5');
    }
  }

  if (!partial || comment !== undefined) {
    if (typeof comment !== 'string' || comment.trim().length < 5 || comment.trim().length > 1000) {
      throw createHttpError(400, 'Comment must be between 5 and 1000 characters');
    }
  }
};

/**
 * Create a new review for a property.
 */
export const createReview = async (userId, propertyId, payload) => {
  if (!isValidObjectId(propertyId)) {
    throw createHttpError(400, 'Invalid propertyId format');
  }

  validateReviewInput(payload);

  const Property = getPropertyModel();
  const property = await Property.findById(propertyId);
  if (!property) {
    throw createHttpError(404, 'Property not found');
  }

  const existing = await Review.findOne({ userId, propertyId });
  if (existing) {
    throw createHttpError(409, 'You have already reviewed this property');
  }

  try {
    const review = await Review.create({
      userId,
      propertyId,
      rating: Number(payload.rating),
      comment: payload.comment.trim(),
    });

    await Review.calculateAverageRating(propertyId);
    return review;
  } catch (error) {
    if (error.code === 11000) {
      throw createHttpError(409, 'You have already reviewed this property');
    }
    throw error;
  }
};

/**
 * Get public paginated reviews and rating summary for a property.
 */
export const getPropertyReviews = async (propertyId, query = {}) => {
  if (!isValidObjectId(propertyId)) {
    throw createHttpError(400, 'Invalid propertyId format');
  }

  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  let dbQuery = Review.find({ propertyId }).sort('-createdAt').skip(skip).limit(limit);
  if (mongoose.models.User) {
    dbQuery = dbQuery.populate('userId', 'name');
  }

  const [reviews, total, summaryAgg] = await Promise.all([
    dbQuery.exec(),
    Review.countDocuments({ propertyId }),
    Review.aggregate([
      { $match: { propertyId: new mongoose.Types.ObjectId(propertyId) } },
      {
        $group: {
          _id: '$propertyId',
          averageRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const summary =
    summaryAgg.length > 0
      ? {
          averageRating: Math.round(summaryAgg[0].averageRating * 10) / 10,
          reviewCount: summaryAgg[0].reviewCount,
        }
      : { averageRating: 0, reviewCount: 0 };

  return {
    reviews,
    summary,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  };
};

/**
 * Update a review (only by the review owner).
 */
export const updateReview = async (reviewId, userId, payload) => {
  if (!isValidObjectId(reviewId)) {
    throw createHttpError(400, 'Invalid reviewId format');
  }

  if (payload.rating === undefined && payload.comment === undefined) {
    throw createHttpError(400, 'Provide rating or comment to update');
  }

  validateReviewInput(payload, { partial: true });

  const review = await Review.findById(reviewId);
  if (!review) {
    throw createHttpError(404, 'Review not found');
  }

  if (String(review.userId) !== String(userId)) {
    throw createHttpError(403, 'You are not authorized to update this review');
  }

  const updates = {};
  if (payload.rating !== undefined) updates.rating = Number(payload.rating);
  if (payload.comment !== undefined) updates.comment = payload.comment.trim();

  const updated = await Review.findByIdAndUpdate(reviewId, updates, {
    new: true,
    runValidators: true,
  });

  await Review.calculateAverageRating(review.propertyId);
  return updated;
};

/**
 * Delete a review (by review owner or admin).
 */
export const deleteReview = async (reviewId, user) => {
  if (!isValidObjectId(reviewId)) {
    throw createHttpError(400, 'Invalid reviewId format');
  }

  const review = await Review.findById(reviewId);
  if (!review) {
    throw createHttpError(404, 'Review not found');
  }

  const userId = String(user._id || user.id);
  const isOwner = String(review.userId) === userId;
  const isAdmin = user.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw createHttpError(403, 'You are not authorized to delete this review');
  }

  await Review.findByIdAndDelete(reviewId);
  await Review.calculateAverageRating(review.propertyId);

  return { deleted: true, propertyId: review.propertyId };
};
