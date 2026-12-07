import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import bookingRoutes from './bookingRoutes.js';
import reviewRoutes from './reviewRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = Router();

// Mount health routes under /api/health
router.use('/health', healthRoutes);

// Mount booking routes under /api/bookings
router.use('/bookings', bookingRoutes);

// Mount review routes under /api/reviews
router.use('/reviews', reviewRoutes);

// Mount admin routes under /api/admin
router.use('/admin', adminRoutes);

export default router;

