import { Router } from 'express';
import { tempOwnerAuth } from '../middleware/tempOwnerAuth.js';
import { uploadPropertyImages } from '../services/uploadService.js';
import {
  createProperty,
  getMyProperties,
  getPropertyById,
  updateProperty,
  updateBedAvailability,
  deleteProperty,
} from '../controllers/propertyController.js';

const router = Router();

router.post('/', tempOwnerAuth, uploadPropertyImages, createProperty);
router.get('/my-listings', tempOwnerAuth, getMyProperties);
router.get('/:id', getPropertyById);
router.put('/:id', tempOwnerAuth, uploadPropertyImages, updateProperty);
router.patch('/:id/beds', tempOwnerAuth, updateBedAvailability);
router.delete('/:id', tempOwnerAuth, deleteProperty);

export default router;
