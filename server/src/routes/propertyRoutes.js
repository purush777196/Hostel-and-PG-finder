import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { tempOwnerAuth } from '../middleware/tempOwnerAuth.js';
import { uploadPropertyImages, uploadVerificationDocs } from '../services/uploadService.js';
import {
  createProperty,
  getMyProperties,
  getOwnerAnalytics,
  getPropertyById,
  updateProperty,
  updatePropertyStatus,
  updateBedAvailability,
  addVerificationDocs,
  deleteVerificationDoc,
  deleteProperty,
} from '../controllers/propertyController.js';

const router = Router();

router.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

router.post('/', tempOwnerAuth, uploadPropertyImages, createProperty);
router.get('/my-listings', tempOwnerAuth, getMyProperties);
router.get('/analytics', tempOwnerAuth, getOwnerAnalytics);
router.get('/:id', getPropertyById);
router.put('/:id', tempOwnerAuth, uploadPropertyImages, updateProperty);
router.patch('/:id/status', tempOwnerAuth, updatePropertyStatus);
router.patch('/:id/beds', tempOwnerAuth, updateBedAvailability);
router.post('/:id/verification-docs', tempOwnerAuth, uploadVerificationDocs, addVerificationDocs);
router.delete('/:id/verification-docs/:docId', tempOwnerAuth, deleteVerificationDoc);
router.delete('/:id', tempOwnerAuth, deleteProperty);

export default router;
