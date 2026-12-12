import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import bookingRoutes from './bookingRoutes.js';
import reviewRoutes from './reviewRoutes.js';
import adminRoutes from './adminRoutes.js';
import propertyRoutes from './propertyRoutes.js';
import pgOperationsRoutes from './pgOperationsRoutes.js';

const router = Router();

// Mount health routes under /api/health
router.use('/health', healthRoutes);

// Mount authentication routes under /api/auth
router.use('/auth', authRoutes);

// Mount property routes under /api/properties
router.use('/properties', propertyRoutes);

// Mount booking routes under /api/bookings
router.use('/bookings', bookingRoutes);

// Mount review routes under /api/reviews
router.use('/reviews', reviewRoutes);

// Mount admin routes under /api/admin
router.use('/admin', adminRoutes);

// Student resident operations
router.use('/operations', pgOperationsRoutes);

export default router;
