import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import bookingRoutes from './bookingRoutes.js';

const router = Router();

// Mount health routes under /api/health
router.use('/health', healthRoutes);

// Mount booking routes under /api/bookings
router.use('/bookings', bookingRoutes);

export default router;

