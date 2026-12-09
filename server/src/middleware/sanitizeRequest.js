import {
  sanitizeObjectKeys,
  sanitizePropertyTextFields,
} from '../utils/sanitizeInput.js';

/**
 * Strips MongoDB operator injection keys from req.body and req.query.
 */
export const sanitizeRequest = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObjectKeys(req.body);
  }

  if (req.query && typeof req.query === 'object') {
    for (const key of Object.keys(req.query)) {
      if (key.startsWith('$') || key.includes('.')) {
        delete req.query[key];
      }
    }
  }

  return next();
};

/**
 * Cleans HTML markup and surrounding whitespace from property text fields on req.body.
 */
export const sanitizePropertyBody = (req, res, next) => {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    Object.assign(req.body, sanitizePropertyTextFields(req.body));
  }

  return next();
};
