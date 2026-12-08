import { Router } from 'express';
import {
  getPendingProperties,
  approveProperty,
  rejectProperty,
  getDashboardStats,
} from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/authAdapter.js';

const router = Router();

// Protect all admin routes
router.use(requireAuth, requireRole('admin'));

router.get('/properties/pending', getPendingProperties);
router.patch('/properties/:id/approve', approveProperty);
router.patch('/properties/:id/reject', rejectProperty);
router.get('/dashboard', getDashboardStats);

export default router;
