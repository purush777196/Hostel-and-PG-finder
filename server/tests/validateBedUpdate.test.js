import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { validateBedUpdate } from '../src/middleware/validateBedUpdate.js';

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

  validateBedUpdate(req, res, next);
  return { statusCode, payload, nextCalled };
};

describe('validateBedUpdate Middleware', () => {
  for (const validBody of [
    { sharingType: '2-sharing', availableBeds: 3 },
    { sharingType: '1-sharing', availableBeds: 0 },
  ]) {
    test(`calls next() for valid payload ${JSON.stringify(validBody)}`, () => {
      const result = invokeMiddleware(validBody);

      assert.equal(result.nextCalled, true);
      assert.equal(result.statusCode, null);
      assert.equal(result.payload, null);
    });
  }

  for (const body of [{ sharingType: '5-sharing', availableBeds: 2 }, { availableBeds: 2 }]) {
    test(`returns 400 and skips next() for invalid sharingType (${body.sharingType ?? 'missing'})`, () => {
      const result = invokeMiddleware(body);

      assert.equal(result.nextCalled, false);
      assert.equal(result.statusCode, 400);
      assert.equal(result.payload.success, false);
      assert.equal(result.payload.message, 'Invalid bed update payload');
      assert.ok(Array.isArray(result.payload.errors));
      assert.ok(result.payload.errors.some((err) => /sharingType/i.test(err)));
    });
  }

  for (const invalidBeds of [-1, 2.5, '3', NaN]) {
    test(`returns 400 and skips next() for invalid availableBeds (${String(invalidBeds)})`, () => {
      const result = invokeMiddleware({ sharingType: '2-sharing', availableBeds: invalidBeds });

      assert.equal(result.nextCalled, false);
      assert.equal(result.statusCode, 400);
      assert.equal(result.payload.success, false);
      assert.equal(result.payload.message, 'Invalid bed update payload');
      assert.ok(Array.isArray(result.payload.errors));
      assert.ok(result.payload.errors.some((err) => /availableBeds/i.test(err)));
    });
  }
});
