import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import propertyRoutes from './propertyRoutes.js';

const router = Router();

// Mount health routes under /api/health
router.use('/health', healthRoutes);

// Mount property routes under /api/properties
router.use('/properties', propertyRoutes);

export default router;

