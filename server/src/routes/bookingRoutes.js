import { Router } from 'express';
import {
  createBooking,
  getMyBookings,
  getOwnerBookings,
  updateBookingStatus,
} from '../controllers/bookingController.js';
import { requireAuth, requireRole } from '../middleware/authAdapter.js';

const router = Router();

// Seeker routes
router.post('/', requireAuth, requireRole('seeker'), createBooking);
router.get('/my', requireAuth, requireRole('seeker'), getMyBookings);

// Owner routes
router.get('/owner', requireAuth, requireRole('owner'), getOwnerBookings);

// Shared status update route (Owner: confirm/reject, Seeker: cancel)
router.patch('/:id/status', requireAuth, requireRole('owner', 'seeker'), updateBookingStatus);

export default router;
