const isPlainObject = (value) => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

/**
 * Strips HTML tags and trims string inputs; returns non-string values unchanged.
 */
export const stripHtmlTags = (value) => {
  if (typeof value !== 'string') {
    return value;
  }
  return value.replace(/<[^>]*>/g, '').trim();
};

/**
 * Recursively strips keys starting with '$' or containing '.' from plain objects and arrays
 * to prevent MongoDB operator injection.
 */
export const sanitizeObjectKeys = (input) => {
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeObjectKeys(item));
  }

  if (!isPlainObject(input)) {
    return input;
  }

  const sanitized = {};
  for (const [key, value] of Object.entries(input)) {
    if (key.startsWith('$') || key.includes('.')) {
      continue;
    }
    sanitized[key] = sanitizeObjectKeys(value);
  }
  return sanitized;
};

/**
 * Returns a cloned property payload with key text fields cleaned via stripHtmlTags
 * without mutating the original object.
 */
export const sanitizePropertyTextFields = (payload) => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return payload;
  }

  const sanitized = { ...payload };

  if (sanitized.name !== undefined) {
    sanitized.name = stripHtmlTags(sanitized.name);
  }

  if (sanitized.description !== undefined) {
    sanitized.description = stripHtmlTags(sanitized.description);
  }

  if (isPlainObject(sanitized.location)) {
    sanitized.location = { ...sanitized.location };
    if (sanitized.location.address !== undefined) {
      sanitized.location.address = stripHtmlTags(sanitized.location.address);
    }
  }

  if (Array.isArray(sanitized.rules)) {
    sanitized.rules = sanitized.rules.map((entry) =>
      typeof entry === 'string' ? stripHtmlTags(entry) : entry
    );
  }

  return sanitized;
};
