import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  RATING_CATEGORIES,
  clampRating,
  calculateCategoryAverages,
  summarizePropertyRatings,
  getRatingLabel,
} from '../src/utils/ratingHelper.js';

describe('ratingHelper Utility', () => {
  test('clampRating clamps values within [1, 5], rounds to 1 decimal, and returns null for invalid inputs', () => {
    assert.equal(clampRating(0), 1);
    assert.equal(clampRating(-2), 1);
    assert.equal(clampRating(5.8), 5);
    assert.equal(clampRating(10), 5);
    assert.equal(clampRating(4.36), 4.4);
    assert.equal(clampRating('3.24'), 3.2);

    assert.equal(clampRating(null), null);
    assert.equal(clampRating(undefined), null);
    assert.equal(clampRating(''), null);
    assert.equal(clampRating(NaN), null);
    assert.equal(clampRating('not-a-number'), null);
  });

  test('calculateCategoryAverages returns zero defaults for empty/non-array inputs and averages valid scores', () => {
    const zeroAverages = {
      cleanliness: 0,
      food: 0,
      safety: 0,
      wifi: 0,
      valueForMoney: 0,
    };

    assert.deepEqual(Object.keys(zeroAverages), RATING_CATEGORIES);
    assert.deepEqual(calculateCategoryAverages([]), zeroAverages);
    assert.deepEqual(calculateCategoryAverages(null), zeroAverages);
    assert.deepEqual(calculateCategoryAverages('invalid'), zeroAverages);

    const averages = calculateCategoryAverages([
      {
        ratings: { cleanliness: 5, food: 4, safety: 5, wifi: 4, valueForMoney: 5 },
      },
      {
        cleanliness: 4,
        food: 3,
        safety: 0, // out-of-range ignored
        wifi: 5,
      },
      {
        ratings: { cleanliness: 4, food: 6, wifi: 4 }, // 6 ignored
      },
    ]);

    assert.deepEqual(averages, {
      cleanliness: 4.3,
      food: 3.5,
      safety: 5,
      wifi: 4.3,
      valueForMoney: 5,
    });
  });

  test('summarizePropertyRatings aggregates distribution, averageRating, and skips invalid ratings', () => {
    assert.deepEqual(summarizePropertyRatings([]), {
      totalReviews: 0,
      averageRating: 0,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      categoryAverages: {
        cleanliness: 0,
        food: 0,
        safety: 0,
        wifi: 0,
        valueForMoney: 0,
      },
    });

    const summary = summarizePropertyRatings([
      { rating: 5, ratings: { cleanliness: 5, food: 4, safety: 5, wifi: 5, valueForMoney: 4 } },
      { rating: 4, cleanliness: 4, food: 4, safety: 4, wifi: 3, valueForMoney: 4 },
      { rating: 3.6, ratings: { cleanliness: 3, food: 4 } },
      { rating: 0, ratings: { cleanliness: 5 } }, // invalid overall rating skipped for totalReviews
      { rating: 6 }, // out-of-range overall rating skipped
      { rating: 'bad' },
    ]);

    assert.deepEqual(summary, {
      totalReviews: 3,
      averageRating: 4.2,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 2, 5: 1 },
      categoryAverages: {
        cleanliness: 4.3,
        food: 4,
        safety: 4.5,
        wifi: 4,
        valueForMoney: 4,
      },
    });
  });

  test('getRatingLabel maps averageRating and totalReviews to rating tier labels', () => {
    assert.equal(getRatingLabel(4.8, 0), 'New Listing');
    assert.equal(getRatingLabel(0, 5), 'New Listing');
    assert.equal(getRatingLabel(NaN, 3), 'New Listing');
    assert.equal(getRatingLabel(null, 3), 'New Listing');

    assert.equal(getRatingLabel(4.5, 2), 'Exceptional');
    assert.equal(getRatingLabel(4.9, 10), 'Exceptional');
    assert.equal(getRatingLabel(4.0, 4), 'Very Good');
    assert.equal(getRatingLabel(4.4, 4), 'Very Good');
    assert.equal(getRatingLabel(3.0, 4), 'Good');
    assert.equal(getRatingLabel(3.9, 4), 'Good');
    assert.equal(getRatingLabel(2.9, 4), 'Fair');
    assert.equal(getRatingLabel(1.5, 2), 'Fair');
  });
});
