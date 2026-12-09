import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMoveInCost,
  calculateProRataRent,
} from '../src/utils/rentCalculator.js';

describe('rentCalculator Utility', () => {
  test('calculateMoveInCost computes itemized total and rounds totalMoveInPayable to 2 decimals', () => {
    const result = calculateMoveInCost({
      monthlyRent: 9500.55,
      securityDeposit: 15000,
      maintenanceFee: 499.95,
      discount: 1000.1,
    });

    assert.deepEqual(result, {
      monthlyRent: 9500.55,
      securityDeposit: 15000,
      maintenanceFee: 499.95,
      appliedDiscount: 1000.1,
      totalMoveInPayable: 24000.4,
    });
  });

  test('calculateMoveInCost caps discount at subtotal so totalMoveInPayable never goes negative', () => {
    const result = calculateMoveInCost({
      monthlyRent: 8000,
      securityDeposit: 10000,
      maintenanceFee: 500,
      discount: 50000,
    });

    assert.deepEqual(result, {
      monthlyRent: 8000,
      securityDeposit: 10000,
      maintenanceFee: 500,
      appliedDiscount: 18500,
      totalMoveInPayable: 0,
    });
  });

  test('calculateMoveInCost normalizes missing, negative, and NaN inputs to 0', () => {
    const zeroResult = {
      monthlyRent: 0,
      securityDeposit: 0,
      maintenanceFee: 0,
      appliedDiscount: 0,
      totalMoveInPayable: 0,
    };

    assert.deepEqual(calculateMoveInCost(), zeroResult);
    assert.deepEqual(
      calculateMoveInCost({
        monthlyRent: -5000,
        securityDeposit: NaN,
        maintenanceFee: -100,
        discount: 'invalid',
      }),
      zeroResult
    );
  });

  test('calculateProRataRent computes mid-month and rounded fractional amounts', () => {
    assert.equal(
      calculateProRataRent({ monthlyRent: 9000, remainingDays: 15, daysInMonth: 30 }),
      4500
    );
    assert.equal(
      calculateProRataRent({ monthlyRent: 10000, remainingDays: 10, daysInMonth: 30 }),
      3333
    );
  });

  test('calculateProRataRent handles zero, clamped, negative, and missing inputs safely', () => {
    assert.equal(
      calculateProRataRent({ monthlyRent: 9000, remainingDays: 0, daysInMonth: 30 }),
      0
    );
    assert.equal(
      calculateProRataRent({ monthlyRent: 9000, remainingDays: 45, daysInMonth: 30 }),
      9000
    );
    assert.equal(
      calculateProRataRent({ monthlyRent: -9000, remainingDays: -5, daysInMonth: 0 }),
      0
    );
    assert.equal(calculateProRataRent(), 0);
  });
});
