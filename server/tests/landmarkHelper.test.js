import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_LANDMARK_CATEGORIES,
  normalizeLandmarks,
  formatLandmarkBadge,
} from '../src/utils/landmarkHelper.js';

describe('landmarkHelper Utility', () => {
  test('normalizeLandmarks normalizes names/categories, computes Haversine or fallback distances, and sorts ascending', () => {
    const propertyCoords = { lat: 17.4401, lng: 78.3489 };

    const result = normalizeLandmarks(
      [
        { name: '  Central Stadium  ', category: 'stadium', distanceKm: 5.236 },
        { name: '  Unknown Distance Market ', category: 'market' },
        {
          name: '  HITEC Metro  ',
          category: 'METRO',
          coordinates: { lat: 17.4486, lng: 78.3808 },
        },
        { name: ' IIIT Hyderabad ', category: 'College', distanceKm: 0.8 },
      ],
      propertyCoords
    );

    assert.ok(VALID_LANDMARK_CATEGORIES.includes('college'));
    assert.deepEqual(result, [
      { name: 'IIIT Hyderabad', category: 'college', distanceKm: 0.8 },
      { name: 'HITEC Metro', category: 'metro', distanceKm: 3.51 },
      { name: 'Central Stadium', category: 'other', distanceKm: 5.24 },
      { name: 'Unknown Distance Market', category: 'market', distanceKm: null },
    ]);
  });

  test('normalizeLandmarks filters invalid entries and returns [] for non-array inputs', () => {
    assert.deepEqual(normalizeLandmarks(null), []);
    assert.deepEqual(normalizeLandmarks('not-an-array'), []);
    assert.deepEqual(normalizeLandmarks({}), []);

    const filtered = normalizeLandmarks([
      null,
      'bus stop',
      ['array-entry'],
      { name: '   ', category: 'bus_stop' },
      { category: 'hospital', distanceKm: 1.2 },
      { name: ' Apollo Hospital ', category: 'hospital', distanceKm: -3 },
    ]);

    assert.deepEqual(filtered, [
      { name: 'Apollo Hospital', category: 'hospital', distanceKm: null },
    ]);
  });

  test('formatLandmarkBadge formats meters (< 1 km), kilometers (>= 1 km), and handles missing/invalid inputs', () => {
    assert.equal(
      formatLandmarkBadge({ name: 'HITEC Metro', distanceKm: 0.45 }),
      'HITEC Metro (450 m)'
    );
    assert.equal(
      formatLandmarkBadge({ name: 'DLF Cyber City', distanceKm: 2.36 }),
      'DLF Cyber City (2.4 km)'
    );
    assert.equal(
      formatLandmarkBadge({ name: '  City Market  ', distanceKm: null }),
      'City Market'
    );
    assert.equal(
      formatLandmarkBadge({ name: 'Bus Stop', distanceKm: -1 }),
      'Bus Stop'
    );
    assert.equal(formatLandmarkBadge({ name: 'Local Park' }), 'Local Park');
    assert.equal(formatLandmarkBadge(null), '');
    assert.equal(formatLandmarkBadge({ name: '   ', distanceKm: 1.5 }), '');
  });
});
