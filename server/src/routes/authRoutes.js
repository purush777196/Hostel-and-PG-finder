import { Router } from 'express';
import {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  demoLogin,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

// Public authentication routes
router.post('/register', register);
router.post('/login', login);
router.post('/demo-login', demoLogin);

// Protected authentication routes
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

export default router;
