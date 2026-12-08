const ALLOWED_STATUSES = ['draft', 'active', 'paused'];

/**
 * Validates payload for property status updates.
 */
export const validateStatusUpdate = (req, res, next) => {
  const { status } = req.body || {};

  if (!ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid status value. Allowed values: draft, active, paused',
    });
  }

  return next();
};

export default validateStatusUpdate;
