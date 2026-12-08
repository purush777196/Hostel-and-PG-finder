import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { validateObjectId } from '../src/middleware/validateObjectId.js';

const invokeMiddleware = (middleware, params = {}) => {
  const req = { params };
  let statusCode = null;
  let body = null;
  let nextCalled = false;

  const res = {
    status(code) {
      statusCode = code;
      return res;
    },
    json(payload) {
      body = payload;
      return res;
    },
  };

  const next = () => {
    nextCalled = true;
  };

  middleware(req, res, next);
  return { statusCode, body, nextCalled };
};

describe('validateObjectId Middleware', () => {
  test('calls next() and sends no response for a valid 24-character ObjectId', () => {
    const validId = new mongoose.Types.ObjectId().toString();
    const result = invokeMiddleware(validateObjectId(), { id: validId });

    assert.equal(result.nextCalled, true);
    assert.equal(result.statusCode, null);
    assert.equal(result.body, null);
  });

  for (const invalidId of ['invalid-id', '12345']) {
    test(`returns 400 and skips next() for invalid ID "${invalidId}"`, () => {
      const result = invokeMiddleware(validateObjectId(), { id: invalidId });

      assert.equal(result.nextCalled, false);
      assert.equal(result.statusCode, 400);
      assert.deepEqual(result.body, {
        success: false,
        message: 'Invalid ID format',
      });
    });
  }

  test('supports custom parameter names (e.g., docId) for valid and invalid IDs', () => {
    const validId = new mongoose.Types.ObjectId().toString();
    const middleware = validateObjectId('docId');

    const validResult = invokeMiddleware(middleware, { docId: validId });
    assert.equal(validResult.nextCalled, true);
    assert.equal(validResult.statusCode, null);
    assert.equal(validResult.body, null);

    const invalidResult = invokeMiddleware(middleware, { id: validId, docId: 'bad-doc-id' });
    assert.equal(invalidResult.nextCalled, false);
    assert.equal(invalidResult.statusCode, 400);
    assert.deepEqual(invalidResult.body, {
      success: false,
      message: 'Invalid ID format',
    });
  });
});
