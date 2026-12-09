import * as reviewService from '../services/reviewService.js';

export const createReview = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { propertyId } = req.params;
    const review = await reviewService.createReview(userId, propertyId, req.body);

    return res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: review,
    });
  } catch (error) {
    return next(error);
  }
};

export const getPropertyReviews = async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    const result = await reviewService.getPropertyReviews(propertyId, req.query);

    return res.status(200).json({
      success: true,
      data: result.reviews,
      summary: result.summary,
      pagination: result.pagination,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateReview = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { reviewId } = req.params;
    const updated = await reviewService.updateReview(reviewId, userId, req.body);

    return res.status(200).json({
      success: true,
      message: 'Review updated successfully',
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteReview = async (req, res, next) => {
  try {
    const { reviewId } = req.params;
    await reviewService.deleteReview(reviewId, req.user);

    return res.status(200).json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
};
