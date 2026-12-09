import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePropertyOccupancy,
  summarizeOwnerPortfolio,
} from '../src/utils/ownerAnalyticsHelper.js';

describe('ownerAnalyticsHelper Utility', () => {
  test('calculatePropertyOccupancy returns zeros for null, undefined, empty object, or empty rooms', () => {
    const expectedZero = {
      totalBeds: 0,
      occupiedBeds: 0,
      availableBeds: 0,
      occupancyRate: 0,
      occupiedMonthlyRevenue: 0,
      potentialMonthlyRevenue: 0,
    };

    assert.deepEqual(calculatePropertyOccupancy(null), expectedZero);
    assert.deepEqual(calculatePropertyOccupancy(undefined), expectedZero);
    assert.deepEqual(calculatePropertyOccupancy({}), expectedZero);
    assert.deepEqual(calculatePropertyOccupancy({ rooms: [] }), expectedZero);
  });

  test('calculatePropertyOccupancy aggregates multi-room bed counts, occupancyRate, and revenues', () => {
    const stats = calculatePropertyOccupancy({
      rooms: [
        { sharingType: '2-sharing', totalBeds: 10, availableBeds: 4, monthlyRent: 9500 },
        { sharingType: '1-sharing', totalBeds: 4, availableBeds: 2, monthlyRent: 14000 },
      ],
    });

    assert.deepEqual(stats, {
      totalBeds: 14,
      occupiedBeds: 8,
      availableBeds: 6,
      occupancyRate: 57.1,
      occupiedMonthlyRevenue: 85000,
      potentialMonthlyRevenue: 151000,
    });
  });

  test('calculatePropertyOccupancy clamps malformed room counts and negative values safely', () => {
    const stats = calculatePropertyOccupancy({
      rooms: [
        { totalBeds: 4, availableBeds: 9, monthlyRent: 10000 },
        { totalBeds: -3, availableBeds: -2, monthlyRent: -5000 },
        { totalBeds: 2, availableBeds: 1, monthlyRent: -1000 },
      ],
    });

    assert.deepEqual(stats, {
      totalBeds: 6,
      occupiedBeds: 1,
      availableBeds: 5,
      occupancyRate: 16.7,
      occupiedMonthlyRevenue: 0,
      potentialMonthlyRevenue: 40000,
    });
  });

  test('summarizeOwnerPortfolio returns zeros for empty or non-array inputs', () => {
    const expectedZero = {
      totalProperties: 0,
      verifiedProperties: 0,
      totalBeds: 0,
      occupiedBeds: 0,
      availableBeds: 0,
      overallOccupancyRate: 0,
      occupiedMonthlyRevenue: 0,
      potentialMonthlyRevenue: 0,
    };

    assert.deepEqual(summarizeOwnerPortfolio([]), expectedZero);
    assert.deepEqual(summarizeOwnerPortfolio(null), expectedZero);
    assert.deepEqual(summarizeOwnerPortfolio(undefined), expectedZero);
    assert.deepEqual(summarizeOwnerPortfolio('invalid'), expectedZero);
  });

  test('summarizeOwnerPortfolio aggregates verified counts, weighted occupancy, and revenues while skipping nulls', () => {
    const portfolio = summarizeOwnerPortfolio([
      {
        verificationStatus: 'verified',
        rooms: [{ totalBeds: 10, availableBeds: 4, monthlyRent: 9500 }],
      },
      null,
      {
        verificationStatus: 'pending',
        rooms: [{ totalBeds: 4, availableBeds: 1, monthlyRent: 8000 }],
      },
      {
        verificationStatus: 'verified',
        rooms: [],
      },
    ]);

    assert.deepEqual(portfolio, {
      totalProperties: 3,
      verifiedProperties: 2,
      totalBeds: 14,
      occupiedBeds: 9,
      availableBeds: 5,
      overallOccupancyRate: 64.3,
      occupiedMonthlyRevenue: 81000,
      potentialMonthlyRevenue: 127000,
    });
  });
});
