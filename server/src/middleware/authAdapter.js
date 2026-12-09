/**
 * Temporary Authentication & Role Authorization Adapter
 *
 * Integration Contract for Member 1 (Authentication & Role Middleware):
 * Once Member 1's `protect` and `authorize` middlewares are merged,
 * replace these adapters in `bookingRoutes.js` with Member 1's implementations.
 *
 * Expected `req.user` shape:
 * {
 *   _id: ObjectId | string,
 *   role: 'seeker' | 'owner' | 'admin',
 *   name?: string,
 *   email?: string,
 *   phone?: string
 * }
 */

export const requireAuth = (req, res, next) => {
  if (!req.user || (!req.user._id && !req.user.id)) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please log in.',
    });
  }
  return next();
};

export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}`,
      });
    }

    return next();
  };
};
