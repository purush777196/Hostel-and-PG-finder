import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  toggleShortlistId,
  evaluateSavedListingAlert,
} from '../src/utils/shortlistHelper.js';

describe('shortlistHelper Utility', () => {
  test('toggleShortlistId appends, removes, trims, and deduplicates IDs while preserving order', () => {
    assert.deepEqual(
      toggleShortlistId(['  pg-1  ', 'pg-2', 'pg-1', '', '   '], '  pg-3  '),
      {
        ids: ['pg-1', 'pg-2', 'pg-3'],
        added: true,
      }
    );

    assert.deepEqual(
      toggleShortlistId(['pg-1', 'pg-2', 'pg-3'], '  pg-2  '),
      {
        ids: ['pg-1', 'pg-3'],
        added: false,
      }
    );
  });

  test('toggleShortlistId handles non-array currentIds and empty/null propertyId safely', () => {
    assert.deepEqual(toggleShortlistId(null, 'pg-1'), {
      ids: ['pg-1'],
      added: true,
    });
    assert.deepEqual(toggleShortlistId(undefined, 'pg-1'), {
      ids: ['pg-1'],
      added: true,
    });
    assert.deepEqual(toggleShortlistId({}, 'pg-1'), {
      ids: ['pg-1'],
      added: true,
    });

    for (const badId of ['', '   ', null, undefined]) {
      assert.deepEqual(toggleShortlistId(['pg-1', 'pg-1'], badId), {
        ids: ['pg-1'],
        added: false,
      });
    }
  });

  test('evaluateSavedListingAlert detects price drops, budget fit, and available beds', () => {
    const dropped = evaluateSavedListingAlert(
      { savedRent: 10000.5, targetBudget: 8500 },
      {
        rooms: [
          { monthlyRent: 12000, totalBeds: 4, availableBeds: 0 },
          { monthlyRent: 8499.75, totalBeds: 6, availableBeds: 2 },
        ],
      }
    );

    assert.deepEqual(dropped, {
      currentStartingRent: 8499.75,
      hasPriceDrop: true,
      priceDropAmount: 1500.75,
      withinTargetBudget: true,
      hasAvailableBeds: true,
    });

    const unchanged = evaluateSavedListingAlert(
      { savedRent: 9000, targetBudget: 8500 },
      { rooms: [{ monthlyRent: 9000, totalBeds: 5, availableBeds: 0 }] }
    );
    assert.deepEqual(unchanged, {
      currentStartingRent: 9000,
      hasPriceDrop: false,
      priceDropAmount: 0,
      withinTargetBudget: false,
      hasAvailableBeds: false,
    });

    const increased = evaluateSavedListingAlert(
      { savedRent: 8000 },
      { rooms: [{ monthlyRent: 9500, totalBeds: 4, availableBeds: 9 }] } // clamped to 4 > 0
    );
    assert.deepEqual(increased, {
      currentStartingRent: 9500,
      hasPriceDrop: false,
      priceDropAmount: 0,
      withinTargetBudget: false,
      hasAvailableBeds: true,
    });
  });

  test('evaluateSavedListingAlert handles missing savedRent, empty rooms, and null/undefined inputs', () => {
    const noSavedRent = evaluateSavedListingAlert(
      {},
      { rooms: [{ monthlyRent: 7500, totalBeds: 3, availableBeds: 1 }] }
    );
    assert.deepEqual(noSavedRent, {
      currentStartingRent: 7500,
      hasPriceDrop: false,
      priceDropAmount: 0,
      withinTargetBudget: false,
      hasAvailableBeds: true,
    });

    const emptyRooms = evaluateSavedListingAlert(
      { savedRent: 9000, targetBudget: 9500 },
      { rooms: [] }
    );
    assert.deepEqual(emptyRooms, {
      currentStartingRent: null,
      hasPriceDrop: false,
      priceDropAmount: 0,
      withinTargetBudget: false,
      hasAvailableBeds: false,
    });

    assert.deepEqual(evaluateSavedListingAlert(null, undefined), {
      currentStartingRent: null,
      hasPriceDrop: false,
      priceDropAmount: 0,
      withinTargetBudget: false,
      hasAvailableBeds: false,
    });
  });
});
