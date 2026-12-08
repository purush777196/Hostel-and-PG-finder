import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { validatePropertyPayload } from '../src/middleware/validatePropertyPayload.js';

const invokeMiddleware = (body, method = 'POST') => {
  const req = { method, body };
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

  validatePropertyPayload(req, res, next);
  return { statusCode, payload, nextCalled };
};

const validPostBody = (overrides = {}) => ({
  name: 'Green Valley PG',
  genderType: 'co-ed',
  location: { city: 'Bengaluru' },
  rooms: [
    {
      monthlyRent: 8500,
      totalBeds: 4,
      availableBeds: 2,
    },
  ],
  ...overrides,
});

describe('validatePropertyPayload Middleware', () => {
  test('calls next() for a valid non-draft POST payload', () => {
    const result = invokeMiddleware(validPostBody());

    assert.equal(result.nextCalled, true);
    assert.equal(result.statusCode, null);
    assert.equal(result.payload, null);
  });

  test('calls next() for a draft payload even when required fields are omitted', () => {
    const result = invokeMiddleware({ status: 'draft', name: 'Incomplete Draft PG' });

    assert.equal(result.nextCalled, true);
    assert.equal(result.statusCode, null);
    assert.equal(result.payload, null);
  });

  test('returns 400 and skips next() when non-draft POST is missing name, genderType, or location.city', () => {
    const result = invokeMiddleware({});

    assert.equal(result.nextCalled, false);
    assert.equal(result.statusCode, 400);
    assert.equal(result.payload.success, false);
    assert.equal(result.payload.message, 'Validation failed');
    assert.ok(Array.isArray(result.payload.errors));
    assert.ok(result.payload.errors.some((err) => /name/i.test(err)));
    assert.ok(result.payload.errors.some((err) => /genderType/i.test(err)));
    assert.ok(result.payload.errors.some((err) => /location\.city/i.test(err)));
  });

  test('returns 400 when rooms array has negative monthlyRent or availableBeds > totalBeds', () => {
    const negativeRent = invokeMiddleware(
      validPostBody({
        rooms: [{ monthlyRent: -100, totalBeds: 4, availableBeds: 2 }],
      })
    );
    assert.equal(negativeRent.nextCalled, false);
    assert.equal(negativeRent.statusCode, 400);
    assert.equal(negativeRent.payload.success, false);
    assert.equal(negativeRent.payload.message, 'Validation failed');
    assert.ok(negativeRent.payload.errors.some((err) => /monthlyRent/i.test(err)));

    const excessBeds = invokeMiddleware(
      validPostBody({
        rooms: [{ monthlyRent: 6000, totalBeds: 2, availableBeds: 5 }],
      })
    );
    assert.equal(excessBeds.nextCalled, false);
    assert.equal(excessBeds.statusCode, 400);
    assert.equal(excessBeds.payload.success, false);
    assert.equal(excessBeds.payload.message, 'Validation failed');
    assert.ok(excessBeds.payload.errors.some((err) => /availableBeds/i.test(err)));
  });

  test('handles stringified JSON rooms from multipart/form-data', () => {
    const invalidStringified = invokeMiddleware(
      validPostBody({
        rooms: JSON.stringify([{ monthlyRent: 7000, totalBeds: 3, availableBeds: 4 }]),
      })
    );
    assert.equal(invalidStringified.nextCalled, false);
    assert.equal(invalidStringified.statusCode, 400);
    assert.equal(invalidStringified.payload.success, false);
    assert.equal(invalidStringified.payload.message, 'Validation failed');

    const validStringified = invokeMiddleware(
      validPostBody({
        rooms: JSON.stringify([{ monthlyRent: 7000, totalBeds: 3, availableBeds: 1 }]),
      })
    );
    assert.equal(validStringified.nextCalled, true);
    assert.equal(validStringified.statusCode, null);
  });
});
