import { Router } from 'express';
import {
  createReview,
  getPropertyReviews,
  updateReview,
  deleteReview,
} from '../controllers/reviewController.js';
import { requireAuth } from '../middleware/authAdapter.js';

const router = Router();

// Public: get all reviews and rating summary for a property
router.get('/:propertyId', getPropertyReviews);

// Authenticated: submit a review for a property
router.post('/:propertyId', requireAuth, createReview);

// Authenticated (owner): update a review
router.patch('/:reviewId', requireAuth, updateReview);

// Authenticated (owner or admin): delete a review
router.delete('/:reviewId', requireAuth, deleteReview);

export default router;
