import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { isValidCoordinates, calculateDistanceKm } from '../src/utils/geoUtils.js';
import { validatePropertyPayload } from '../src/middleware/validatePropertyPayload.js';

const invokePayloadMiddleware = (body) => {
  const req = { method: 'POST', body };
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

  validatePropertyPayload(req, res, () => {
    nextCalled = true;
  });

  return { statusCode, payload, nextCalled };
};

describe('geoUtils Utility', () => {
  test('isValidCoordinates returns true for valid coordinates and boundary values', () => {
    assert.equal(isValidCoordinates({ lat: 17.4401, lng: 78.3489 }), true);
    assert.equal(isValidCoordinates({ lat: -90, lng: -180 }), true);
    assert.equal(isValidCoordinates({ lat: 90, lng: 180 }), true);
    assert.equal(isValidCoordinates({ lat: 0, lng: 0 }), true);
  });

  test('isValidCoordinates returns false for out-of-range, string, NaN, null, and empty values', () => {
    for (const invalid of [
      { lat: 91, lng: 78.3 },
      { lat: 17.4, lng: -181 },
      { lat: '17.4', lng: '78.3' },
      { lat: NaN, lng: 78.3 },
      null,
      {},
    ]) {
      assert.equal(isValidCoordinates(invalid), false);
    }
  });

  test('calculateDistanceKm computes Haversine distance and returns null for invalid points', () => {
    const gachibowli = { lat: 17.4401, lng: 78.3489 };
    const hyderabad = { lat: 17.385, lng: 78.4867 };

    assert.equal(calculateDistanceKm(gachibowli, gachibowli), 0);
    assert.equal(calculateDistanceKm(gachibowli, hyderabad), 15.85);
    assert.equal(calculateDistanceKm({ lat: 95, lng: 78 }, hyderabad), null);
    assert.equal(calculateDistanceKm(gachibowli, null), null);
  });

  test('validatePropertyPayload accepts valid location.coordinates and rejects invalid coordinates', () => {
    const validRes = invokePayloadMiddleware({
      name: 'Cyber Tower PG',
      genderType: 'co-ed',
      location: {
        city: 'Hyderabad',
        coordinates: { lat: 17.4401, lng: 78.3489 },
      },
    });
    assert.equal(validRes.nextCalled, true);
    assert.equal(validRes.statusCode, null);

    const invalidRes = invokePayloadMiddleware({
      name: 'Cyber Tower PG',
      genderType: 'co-ed',
      location: {
        city: 'Hyderabad',
        coordinates: { lat: 95, lng: 78.3489 },
      },
    });
    assert.equal(invalidRes.nextCalled, false);
    assert.equal(invalidRes.statusCode, 400);
    assert.equal(invalidRes.payload.success, false);
    assert.equal(invalidRes.payload.message, 'Validation failed');
    assert.ok(invalidRes.payload.errors.some((err) => /coordinates/i.test(err)));
  });
});
