import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import propertyRoutes from './propertyRoutes.js';
import pgOperationsRoutes from './pgOperationsRoutes.js';
import adminModerationRoutes from './adminModerationRoutes.js';

const router = Router();

// Mount health routes under /api/health
router.use('/health', healthRoutes);

// Mount property routes under /api/properties
router.use('/properties', propertyRoutes);

// Mount PG operations routes under /api/operations
router.use('/operations', pgOperationsRoutes);

// Mount admin moderation routes under /api/admin
router.use('/admin', adminModerationRoutes);

export default router;

