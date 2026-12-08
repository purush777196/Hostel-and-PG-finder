import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { validateStatusUpdate } from '../src/middleware/validateStatusUpdate.js';

const invokeMiddleware = (body) => {
  const req = { body };
  let statusCode = null;
  let payload = null;
  let nextCalled = false;

  const res = {
    status(code) {
      statusCode = code;
      return res;
    },
    json(data) {
      payload = data;
      return res;
    },
  };

  const next = () => {
    nextCalled = true;
  };

  validateStatusUpdate(req, res, next);
  return { statusCode, payload, nextCalled };
};

describe('validateStatusUpdate Middleware', () => {
  for (const validStatus of ['draft', 'active', 'paused']) {
    test(`calls next() and sends no response for valid status "${validStatus}"`, () => {
      const result = invokeMiddleware({ status: validStatus });

      assert.equal(result.nextCalled, true);
      assert.equal(result.statusCode, null);
      assert.equal(result.payload, null);
    });
  }

  for (const invalidStatus of ['archived', 'ACTIVE', 123]) {
    test(`returns 400 and skips next() for invalid status (${JSON.stringify(invalidStatus)})`, () => {
      const result = invokeMiddleware({ status: invalidStatus });

      assert.equal(result.nextCalled, false);
      assert.equal(result.statusCode, 400);
      assert.deepEqual(result.payload, {
        success: false,
        message: 'Invalid status value. Allowed values: draft, active, paused',
      });
    });
  }

  for (const body of [{}, { status: '' }]) {
    test(`returns 400 and skips next() for missing or empty status (${JSON.stringify(body)})`, () => {
      const result = invokeMiddleware(body);

      assert.equal(result.nextCalled, false);
      assert.equal(result.statusCode, 400);
      assert.deepEqual(result.payload, {
        success: false,
        message: 'Invalid status value. Allowed values: draft, active, paused',
      });
    });
  }
});
