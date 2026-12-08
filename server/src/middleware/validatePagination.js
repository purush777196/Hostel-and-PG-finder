const parsePositiveInt = (value) => {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= 1 ? value : null;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) {
      return null;
    }
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : null;
  }

  return null;
};

/**
 * Middleware factory that validates and normalizes pagination query parameters.
 */
export const validatePagination = (options = {}) => {
  const { defaultLimit = 10, maxLimit = 50 } = options;

  return (req, res, next) => {
    const query = req.query || {};
    const errors = [];

    let page = 1;
    if (query.page !== undefined) {
      const parsedPage = parsePositiveInt(query.page);
      if (parsedPage === null) {
        errors.push('page must be a positive integer');
      } else {
        page = parsedPage;
      }
    }

    let limit = defaultLimit;
    if (query.limit !== undefined) {
      const parsedLimit = parsePositiveInt(query.limit);
      if (parsedLimit === null) {
        errors.push('limit must be a positive integer');
      } else {
        limit = Math.min(parsedLimit, maxLimit);
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination parameters',
        errors,
      });
    }

    req.pagination = {
      page,
      limit,
      skip: (page - 1) * limit,
    };

    return next();
  };
};

export default validatePagination;
