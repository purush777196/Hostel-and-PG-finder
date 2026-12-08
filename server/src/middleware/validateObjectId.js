import mongoose from 'mongoose';

/**
 * Middleware factory that validates a route parameter as a MongoDB ObjectId.
 */
export const validateObjectId = (paramName = 'id') => (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params[paramName])) {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID format',
    });
  }

  return next();
};

export default validateObjectId;
