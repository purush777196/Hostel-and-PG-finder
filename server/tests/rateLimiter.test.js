import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { createRateLimiter } from '../src/middleware/rateLimiter.js';

const invokeLimiter = (limiter, req = {}) => {
  const headers = {};
  let statusCode = null;
  let payload = null;
  let nextCalled = false;

  const res = {
    set(name, value) {
      headers[name] = value;
    },
    status(code) {
      statusCode = code;
      return res;
    },
    json(data) {
      payload = data;
      return res;
    },
  };

  limiter(req, res, () => {
    nextCalled = true;
  });

  return { headers, statusCode, payload, nextCalled };
};

describe('createRateLimiter Middleware', () => {
  test('allows requests up to max and sets decrementing rate-limit headers', () => {
    const limiter = createRateLimiter({ windowMs: 10_000, max: 2 });

    const first = invokeLimiter(limiter, { ip: '10.0.0.1' });
    assert.equal(first.nextCalled, true);
    assert.equal(first.statusCode, null);
    assert.equal(first.headers['X-RateLimit-Limit'], '2');
    assert.equal(first.headers['X-RateLimit-Remaining'], '1');

    const second = invokeLimiter(limiter, { ip: '10.0.0.1' });
    assert.equal(second.nextCalled, true);
    assert.equal(second.statusCode, null);
    assert.equal(second.headers['X-RateLimit-Limit'], '2');
    assert.equal(second.headers['X-RateLimit-Remaining'], '0');
  });

  test('returns 429 with Retry-After and skips next() when max is exceeded', () => {
    const message = 'Rate limit exceeded';
    const limiter = createRateLimiter({ windowMs: 10_000, max: 2, message });

    invokeLimiter(limiter, { ip: '10.0.0.2' });
    invokeLimiter(limiter, { ip: '10.0.0.2' });

    const blocked = invokeLimiter(limiter, { ip: '10.0.0.2' });
    assert.equal(blocked.nextCalled, false);
    assert.equal(blocked.statusCode, 429);
    assert.deepEqual(blocked.payload, {
      success: false,
      message,
    });
    assert.equal(blocked.headers['X-RateLimit-Limit'], '2');
    assert.equal(blocked.headers['X-RateLimit-Remaining'], '0');
    assert.ok(Number(blocked.headers['Retry-After']) > 0);
  });

  test('tracks separate clients independently by req.user.id or req.ip', () => {
    const limiter = createRateLimiter({ windowMs: 10_000, max: 1 });

    const userA1 = invokeLimiter(limiter, { user: { id: 'owner-a' }, ip: '10.0.0.1' });
    const userA2 = invokeLimiter(limiter, { user: { id: 'owner-a' }, ip: '10.0.0.1' });
    const userB1 = invokeLimiter(limiter, { user: { id: 'owner-b' }, ip: '10.0.0.1' });
    const ipClient = invokeLimiter(limiter, { ip: '10.0.0.9' });

    assert.equal(userA1.nextCalled, true);
    assert.equal(userA2.nextCalled, false);
    assert.equal(userA2.statusCode, 429);
    assert.equal(userB1.nextCalled, true);
    assert.equal(userB1.headers['X-RateLimit-Remaining'], '0');
    assert.equal(ipClient.nextCalled, true);
  });

  test('resets request counter after windowMs elapses', async () => {
    const limiter = createRateLimiter({ windowMs: 40, max: 1 });

    const first = invokeLimiter(limiter, { ip: '10.0.0.5' });
    assert.equal(first.nextCalled, true);

    const blocked = invokeLimiter(limiter, { ip: '10.0.0.5' });
    assert.equal(blocked.nextCalled, false);
    assert.equal(blocked.statusCode, 429);

    await delay(55);

    const afterReset = invokeLimiter(limiter, { ip: '10.0.0.5' });
    assert.equal(afterReset.nextCalled, true);
    assert.equal(afterReset.statusCode, null);
    assert.equal(afterReset.headers['X-RateLimit-Remaining'], '0');
  });
});
