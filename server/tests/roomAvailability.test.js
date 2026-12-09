import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  getAvailabilityStatus,
  validateRoomCapacities,
  adjustRoomAvailableBeds,
} from '../src/utils/roomAvailability.js';

describe('roomAvailability Utility', () => {
  test('getAvailabilityStatus classifies sold_out, limited, and available bed counts', () => {
    assert.equal(getAvailabilityStatus(0, 10), 'sold_out');
    assert.equal(getAvailabilityStatus(3, 0), 'sold_out');
    assert.equal(getAvailabilityStatus(2, 10), 'limited');
    assert.equal(getAvailabilityStatus(2, 8), 'limited');
    assert.equal(getAvailabilityStatus(3, 12), 'limited');
    assert.equal(getAvailabilityStatus(6, 10), 'available');
  });

  test('validateRoomCapacities accepts valid rooms and reports descriptive errors for invalid inputs', () => {
    const validResult = validateRoomCapacities([
      { sharingType: '2-sharing', totalBeds: 10, availableBeds: 4, monthlyRent: 9500 },
      { sharingType: '1-sharing', totalBeds: 2, availableBeds: 0, monthlyRent: 14000 },
    ]);
    assert.deepEqual(validResult, { valid: true, errors: [] });

    const emptyResult = validateRoomCapacities([]);
    assert.equal(emptyResult.valid, false);
    assert.ok(emptyResult.errors.some((err) => /at least one room/i.test(err)));

    const badTotal = validateRoomCapacities([{ totalBeds: 0, availableBeds: 0, monthlyRent: 5000 }]);
    assert.equal(badTotal.valid, false);
    assert.ok(badTotal.errors.some((err) => /totalBeds/i.test(err)));

    const negativeAvail = validateRoomCapacities([
      { totalBeds: 4, availableBeds: -1, monthlyRent: 5000 },
    ]);
    assert.equal(negativeAvail.valid, false);
    assert.ok(negativeAvail.errors.some((err) => /availableBeds/i.test(err)));

    const excessAvail = validateRoomCapacities([
      { totalBeds: 4, availableBeds: 5, monthlyRent: 5000 },
    ]);
    assert.equal(excessAvail.valid, false);
    assert.ok(excessAvail.errors.some((err) => /exceed totalBeds/i.test(err)));

    const negativeRent = validateRoomCapacities([
      { totalBeds: 4, availableBeds: 2, monthlyRent: -500 },
    ]);
    assert.equal(negativeRent.valid, false);
    assert.ok(negativeRent.errors.some((err) => /monthlyRent/i.test(err)));
  });

  test('adjustRoomAvailableBeds adjusts, clamps to [0, totalBeds], and does not mutate original room', () => {
    const original = { sharingType: '2-sharing', totalBeds: 6, availableBeds: 3 };
    const snapshot = { ...original };

    const decremented = adjustRoomAvailableBeds(original, -2);
    assert.equal(decremented.availableBeds, 1);

    const incremented = adjustRoomAvailableBeds(original, 2);
    assert.equal(incremented.availableBeds, 5);

    const clampedMin = adjustRoomAvailableBeds(original, -10);
    assert.equal(clampedMin.availableBeds, 0);

    const clampedMax = adjustRoomAvailableBeds(original, 20);
    assert.equal(clampedMax.availableBeds, 6);

    assert.deepEqual(original, snapshot);
    assert.notEqual(decremented, original);
  });
});
