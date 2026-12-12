import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';

const PUBLIC_REGISTRATION_ROLES = ['student', 'owner'];

/**
 * Ensures MongoDB is connected before running database queries,
 * returning an immediate 503 instead of hanging on Mongoose command buffering.
 */
const ensureDbReady = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      message: 'Database is currently unavailable. Ensure MongoDB is running or configured in server/.env.',
    });
    return false;
  }
  return true;
};

/**
 * Generates a signed JWT for an authenticated user.
 */
const signToken = (user) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured on the server');
  }

  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * POST /api/auth/register
 * Public: Validates input, hashes password, creates user (blocks self-assigning admin), returns JWT and user profile.
 */
export const register = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return;
    const { name, email, password, phone, role } = req.body;

    if (!name?.trim() || !email?.trim() || !password || !phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password, and phone are required',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long',
      });
    }

    const requestedRole = role ? String(role).toLowerCase().trim() : 'student';
    if (requestedRole === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Cannot self-assign admin role during registration',
      });
    }

    if (!PUBLIC_REGISTRATION_ROLES.includes(requestedRole)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role. Choose either student or owner',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone.trim(),
      role: requestedRole,
    });

    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0]?.message || 'Validation failed';
      return res.status(400).json({
        success: false,
        message: firstError,
      });
    }
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }
    return next(error);
  }
};

/**
 * POST /api/auth/login
 * Public: Verifies email and password, returns signed JWT and sanitized user object.
 */
export const login = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return;
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const token = signToken(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/logout
 * Authenticated: Clears auth cookie (if used) and confirms client-side token removal.
 */
export const logout = (_req, res) => {
  res.clearCookie('token');
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

/**
 * GET /api/auth/me
 * Authenticated: Returns the currently authenticated user's profile using req.user.
 */
export const getMe = (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
};

/**
 * PUT /api/auth/profile
 * Authenticated: Updates allowed fields (name, phone) and optionally changes password after verifying current password.
 */
export const updateProfile = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return;
    const { name, phone, currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({
          success: false,
          message: 'Name cannot be empty',
        });
      }
      user.name = String(name).trim();
    }

    if (phone !== undefined) {
      if (!String(phone).trim()) {
        return res.status(400).json({
          success: false,
          message: 'Phone number cannot be empty',
        });
      }
      user.phone = String(phone).trim();
    }

    if (newPassword !== undefined && newPassword !== '') {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password is required to set a new password',
        });
      }

      const isCurrentValid = await user.comparePassword(currentPassword);
      if (!isCurrentValid) {
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect',
        });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 8 characters long',
        });
      }

      user.password = newPassword;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: user.toJSON(),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0]?.message || 'Validation failed';
      return res.status(400).json({
        success: false,
        message: firstError,
      });
    }
    return next(error);
  }
};

/**
 * POST /api/auth/demo-login
 * Public: Accepts a role ('student', 'owner', or 'admin'), auto-creates/upserts the corresponding demo user,
 * and returns a valid signed JWT. Enables one-click demo access without manual registration.
 */
export const demoLogin = async (req, res, next) => {
  try {
    if (!ensureDbReady(res)) return;
    const { role } = req.body;

    const allowedDemoRoles = ['student', 'owner', 'admin'];
    const requestedRole = role ? String(role).toLowerCase().trim() : 'student';

    if (!allowedDemoRoles.includes(requestedRole)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role. Choose 'student', 'owner', or 'admin'",
      });
    }

    // Demo user email mapping
    const demoEmails = {
      student: 'student.demo@pgfinder.local',
      owner: 'owner.demo@pgfinder.local',
      admin: 'admin.demo@pgfinder.local',
    };

    const demoEmail = demoEmails[requestedRole];
    const demoNames = {
      student: 'Demo Student',
      owner: 'Demo Owner',
      admin: 'Demo Admin',
    };

    // Find existing demo user or create new one
    let user = await User.findOne({ email: demoEmail });

    if (!user) {
      user = await User.create({
        name: demoNames[requestedRole],
        email: demoEmail,
        password: 'DemoPass123!',
        phone: '+91 0000000000',
        role: requestedRole,
        roomNumber: requestedRole === 'student' ? 'A-101' : '',
      });
    } else if (user.role !== requestedRole) {
      // Update role if it changed (shouldn't happen in normal usage)
      user.role = requestedRole;
      if (requestedRole === 'student' && !user.roomNumber) {
        user.roomNumber = 'A-101';
      }
      await user.save();
    }

    const token = signToken(user);

    return res.status(200).json({
      success: true,
      message: `Demo login as ${requestedRole} successful`,
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0]?.message || 'Validation failed';
      return res.status(400).json({
        success: false,
        message: firstError,
      });
    }
    return next(error);
  }
};
