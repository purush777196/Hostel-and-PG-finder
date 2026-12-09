import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_COMPARISON_ITEMS,
  buildComparisonMatrix,
} from '../src/utils/propertyComparator.js';

describe('propertyComparator Utility', () => {
  test('returns empty items and null highlights for empty or non-array inputs', () => {
    const expectedEmpty = {
      items: [],
      highlights: {
        lowestStartingRentId: null,
        highestRatedId: null,
        mostAvailableBedsId: null,
      },
    };

    assert.deepEqual(buildComparisonMatrix([]), expectedEmpty);
    assert.deepEqual(buildComparisonMatrix(null), expectedEmpty);
    assert.deepEqual(buildComparisonMatrix(undefined), expectedEmpty);
    assert.deepEqual(buildComparisonMatrix({}), expectedEmpty);
  });

  test('filters non-object entries and caps items at MAX_COMPARISON_ITEMS (4)', () => {
    assert.equal(MAX_COMPARISON_ITEMS, 4);

    const result = buildComparisonMatrix([
      null,
      'invalid-entry',
      { _id: 'p1', name: 'PG 1' },
      { _id: 'p2', name: 'PG 2' },
      ['array-entry'],
      { _id: 'p3', name: 'PG 3' },
      { _id: 'p4', name: 'PG 4' },
      { _id: 'p5', name: 'PG 5' },
    ]);

    assert.equal(result.items.length, 4);
    assert.deepEqual(
      result.items.map((item) => item.id),
      ['p1', 'p2', 'p3', 'p4']
    );
  });

  test('normalizes property fields, startingRent, clamped availableBeds, ratings, and verification', () => {
    const result = buildComparisonMatrix([
      {
        _id: 'pg-1',
        name: '  Sunrise PG  ',
        location: { city: '  Bengaluru  ' },
        rooms: [
          { monthlyRent: 12000, totalBeds: 4, availableBeds: 9 }, // clamped to 4
          { monthlyRent: 8500, totalBeds: 6, availableBeds: 2 },
          { monthlyRent: -500, totalBeds: 2, availableBeds: -1 }, // negative rent ignored, negative beds -> 0
        ],
        averageRating: 4.46,
        verificationStatus: 'verified',
        amenities: ['wifi', 'ac', 'cctv'],
      },
      {
        id: 'pg-2',
        location: {},
        rooms: [],
        rating: 3.8,
        verificationStatus: 'pending',
      },
    ]);

    assert.deepEqual(result.items, [
      {
        id: 'pg-1',
        name: 'Sunrise PG',
        city: 'Bengaluru',
        startingRent: 8500,
        totalAvailableBeds: 6,
        averageRating: 4.5,
        isVerified: true,
        amenitiesCount: 3,
      },
      {
        id: 'pg-2',
        name: 'Unnamed PG',
        city: '',
        startingRent: null,
        totalAvailableBeds: 0,
        averageRating: 3.8,
        isVerified: false,
        amenitiesCount: 0,
      },
    ]);
  });

  test('computes highlights accurately, keeps first-seen on ties, and returns null when none qualify', () => {
    const distinct = buildComparisonMatrix([
      {
        _id: 'pg-cheap',
        name: 'Budget PG',
        rooms: [{ monthlyRent: 6500, totalBeds: 5, availableBeds: 2 }],
        averageRating: 4.1,
      },
      {
        _id: 'pg-rated',
        name: 'Top Rated PG',
        rooms: [{ monthlyRent: 11000, totalBeds: 6, availableBeds: 3 }],
        averageRating: 4.9,
      },
      {
        _id: 'pg-spacious',
        name: 'Spacious PG',
        rooms: [{ monthlyRent: 9000, totalBeds: 12, availableBeds: 8 }],
        averageRating: 4.3,
      },
    ]);

    assert.deepEqual(distinct.highlights, {
      lowestStartingRentId: 'pg-cheap',
      highestRatedId: 'pg-rated',
      mostAvailableBedsId: 'pg-spacious',
    });

    const tied = buildComparisonMatrix([
      {
        _id: 'first',
        rooms: [{ monthlyRent: 7000, totalBeds: 5, availableBeds: 4 }],
        averageRating: 4.5,
      },
      {
        _id: 'second',
        rooms: [{ monthlyRent: 7000, totalBeds: 5, availableBeds: 4 }],
        averageRating: 4.5,
      },
    ]);

    assert.deepEqual(tied.highlights, {
      lowestStartingRentId: 'first',
      highestRatedId: 'first',
      mostAvailableBedsId: 'first',
    });

    const unqualified = buildComparisonMatrix([
      {
        _id: 'pg-empty',
        rooms: [{ totalBeds: 4, availableBeds: 0 }],
        averageRating: 0,
      },
    ]);

    assert.deepEqual(unqualified.highlights, {
      lowestStartingRentId: null,
      highestRatedId: null,
      mostAvailableBedsId: null,
    });
  });
});
