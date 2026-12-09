import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { tempOwnerAuth } from '../middleware/tempOwnerAuth.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { validatePropertyPayload } from '../middleware/validatePropertyPayload.js';
import { validateBedUpdate } from '../middleware/validateBedUpdate.js';
import { validateStatusUpdate } from '../middleware/validateStatusUpdate.js';
import { validateVerificationDoc } from '../middleware/validateVerificationDoc.js';
import { validatePagination } from '../middleware/validatePagination.js';
import { sanitizeRequest, sanitizePropertyBody } from '../middleware/sanitizeRequest.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';
import { handleUploadError } from '../middleware/handleUploadError.js';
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
const writeLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30 });

router.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

router.use(sanitizeRequest);

router.post(
  '/',
  tempOwnerAuth,
  writeLimiter,
  uploadPropertyImages,
  sanitizePropertyBody,
  validatePropertyPayload,
  createProperty
);
router.get('/my-listings', tempOwnerAuth, validatePagination(), getMyProperties);
router.get('/analytics', tempOwnerAuth, getOwnerAnalytics);
router.get('/:id', validateObjectId('id'), getPropertyById);
router.put(
  '/:id',
  tempOwnerAuth,
  validateObjectId('id'),
  uploadPropertyImages,
  sanitizePropertyBody,
  validatePropertyPayload,
  updateProperty
);
router.patch(
  '/:id/status',
  tempOwnerAuth,
  validateObjectId('id'),
  validateStatusUpdate,
  updatePropertyStatus
);
router.patch(
  '/:id/beds',
  tempOwnerAuth,
  validateObjectId('id'),
  validateBedUpdate,
  updateBedAvailability
);
router.post(
  '/:id/verification-docs',
  tempOwnerAuth,
  writeLimiter,
  validateObjectId('id'),
  uploadVerificationDocs,
  validateVerificationDoc,
  addVerificationDocs
);
router.delete('/:id/verification-docs/:docId', tempOwnerAuth, deleteVerificationDoc);
router.delete('/:id', tempOwnerAuth, validateObjectId('id'), deleteProperty);

router.use(handleUploadError);

export default router;
