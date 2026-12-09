const setResponseHeader = (res, name, value) => {
  if (typeof res.set === 'function') {
    res.set(name, String(value));
  } else if (typeof res.setHeader === 'function') {
    res.setHeader(name, String(value));
  }
};

/**
 * Creates an in-memory fixed-window rate limiter middleware without background timers.
 */
export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 30,
  message = 'Too many requests, please try again later.',
} = {}) => {
  const clients = new Map();

  return (req, res, next) => {
    const now = Date.now();

    for (const [clientKey, entry] of clients.entries()) {
      if (now >= entry.resetTime) {
        clients.delete(clientKey);
      }
    }

    const key = req.user?.id || req.ip || 'anonymous';
    let entry = clients.get(key);
    if (!entry) {
      entry = { count: 0, resetTime: now + windowMs };
      clients.set(key, entry);
    }

    entry.count += 1;

    setResponseHeader(res, 'X-RateLimit-Limit', max);
    setResponseHeader(res, 'X-RateLimit-Remaining', Math.max(0, max - entry.count));

    if (entry.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetTime - now) / 1000));
      setResponseHeader(res, 'Retry-After', retryAfterSeconds);
      return res.status(429).json({
        success: false,
        message,
      });
    }

    return next();
  };
};

export default createRateLimiter;
