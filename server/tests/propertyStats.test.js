import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePropertyMetrics,
  aggregateOwnerAnalytics,
} from '../src/utils/propertyStats.js';

describe('propertyStats Utility', () => {
  test('calculatePropertyMetrics computes totals, occupancyRate, startingRent, and revenue across rooms', () => {
    const metrics = calculatePropertyMetrics({
      rooms: [
        { sharingType: '2-sharing', totalBeds: 10, availableBeds: 4, monthlyRent: 9500 },
        { sharingType: '1-sharing', totalBeds: 4, availableBeds: 2, monthlyRent: 14000 },
      ],
    });

    assert.deepEqual(metrics, {
      totalBeds: 14,
      availableBeds: 6,
      occupiedBeds: 8,
      occupancyRate: 57.1,
      startingRent: 9500,
      estimatedMonthlyRevenue: 85000,
    });
  });

  test('calculatePropertyMetrics safely handles missing, empty, and zero-bed rooms', () => {
    const zeroMetrics = {
      totalBeds: 0,
      availableBeds: 0,
      occupiedBeds: 0,
      occupancyRate: 0,
      startingRent: 0,
      estimatedMonthlyRevenue: 0,
    };

    assert.deepEqual(calculatePropertyMetrics({}), zeroMetrics);
    assert.deepEqual(calculatePropertyMetrics({ rooms: [] }), zeroMetrics);
    assert.deepEqual(
      calculatePropertyMetrics({
        rooms: [{ sharingType: '2-sharing', totalBeds: 0, availableBeds: 0, monthlyRent: 6000 }],
      }),
      {
        ...zeroMetrics,
        startingRent: 6000,
      }
    );
  });

  test('aggregateOwnerAnalytics aggregates counts, occupancy, revenue, and breakdown across statuses', () => {
    const analytics = aggregateOwnerAnalytics([
      {
        _id: 'prop-1',
        name: 'Active PG',
        status: 'active',
        isApproved: true,
        rooms: [
          { totalBeds: 10, availableBeds: 4, monthlyRent: 9500 },
          { totalBeds: 4, availableBeds: 2, monthlyRent: 14000 },
        ],
      },
      {
        _id: 'prop-2',
        name: 'Paused PG',
        status: 'paused',
        isApproved: false,
        rooms: [{ totalBeds: 4, availableBeds: 1, monthlyRent: 8000 }],
      },
      {
        _id: 'prop-3',
        name: 'Draft PG',
        status: 'draft',
        isApproved: false,
        rooms: [],
      },
    ]);

    assert.equal(analytics.totalProperties, 3);
    assert.equal(analytics.activeListings, 1);
    assert.equal(analytics.pausedListings, 1);
    assert.equal(analytics.draftListings, 1);
    assert.equal(analytics.totalBeds, 18);
    assert.equal(analytics.occupiedBeds, 11);
    assert.equal(analytics.occupancyRate, 61.1);
    assert.equal(analytics.estimatedMonthlyRevenue, 109000);
    assert.deepEqual(analytics.properties, [
      {
        _id: 'prop-1',
        name: 'Active PG',
        status: 'active',
        isApproved: true,
        totalBeds: 14,
        availableBeds: 6,
        occupiedBeds: 8,
        occupancyRate: 57.1,
        estimatedMonthlyRevenue: 85000,
      },
      {
        _id: 'prop-2',
        name: 'Paused PG',
        status: 'paused',
        isApproved: false,
        totalBeds: 4,
        availableBeds: 1,
        occupiedBeds: 3,
        occupancyRate: 75,
        estimatedMonthlyRevenue: 24000,
      },
      {
        _id: 'prop-3',
        name: 'Draft PG',
        status: 'draft',
        isApproved: false,
        totalBeds: 0,
        availableBeds: 0,
        occupiedBeds: 0,
        occupancyRate: 0,
        estimatedMonthlyRevenue: 0,
      },
    ]);
  });

  test('aggregateOwnerAnalytics returns zeroed totals for an empty property list', () => {
    assert.deepEqual(aggregateOwnerAnalytics([]), {
      totalProperties: 0,
      activeListings: 0,
      pausedListings: 0,
      draftListings: 0,
      totalBeds: 0,
      occupiedBeds: 0,
      occupancyRate: 0,
      estimatedMonthlyRevenue: 0,
      properties: [],
    });
  });
});
