const VALID_SHARING_TYPES = ['1-sharing', '2-sharing', '3-sharing', '4-sharing'];

/**
 * Validates payload for quick bed availability updates.
 */
export const validateBedUpdate = (req, res, next) => {
  const { sharingType, availableBeds } = req.body || {};
  const errors = [];

  if (!VALID_SHARING_TYPES.includes(sharingType)) {
    errors.push('sharingType must be one of: 1-sharing, 2-sharing, 3-sharing, 4-sharing');
  }

  if (
    typeof availableBeds !== 'number' ||
    !Number.isInteger(availableBeds) ||
    availableBeds < 0
  ) {
    errors.push('availableBeds must be a non-negative integer');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid bed update payload',
      errors,
    });
  }

  return next();
};

export default validateBedUpdate;
