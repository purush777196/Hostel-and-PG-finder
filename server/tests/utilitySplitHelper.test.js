import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMeterUsage,
  splitUtilityBill,
} from '../src/utils/utilitySplitHelper.js';

describe('utilitySplitHelper Utility', () => {
  test('calculateMeterUsage rejects missing, null, empty, NaN, negative, and decreasing readings', () => {
    const invalidCases = [
      {},
      { previousReading: null, currentReading: 120 },
      { previousReading: 100, currentReading: null },
      { previousReading: '', currentReading: 120 },
      { previousReading: 100, currentReading: '' },
      { previousReading: Number.NaN, currentReading: 120 },
      { previousReading: -5, currentReading: 120 },
      { previousReading: 10, currentReading: -1 },
    ];

    for (const input of invalidCases) {
      assert.deepEqual(calculateMeterUsage(input), {
        valid: false,
        error: 'Valid non-negative meter readings are required',
      });
    }

    assert.deepEqual(
      calculateMeterUsage({ previousReading: 250, currentReading: 240 }),
      {
        valid: false,
        error: 'Current meter reading cannot be less than previous reading',
      }
    );
  });

  test('calculateMeterUsage computes usage and bill with default rate, custom rates, and freeUnits clamping', () => {
    assert.deepEqual(
      calculateMeterUsage({ previousReading: 100, currentReading: 150 }),
      {
        valid: true,
        unitsConsumed: 50,
        billableUnits: 50,
        energyCharge: 400,
        fixedCharge: 0,
        totalBill: 400,
      }
    );

    assert.deepEqual(
      calculateMeterUsage({
        previousReading: 120.25,
        currentReading: 200.75,
        ratePerUnit: 9.5,
        freeUnits: 20,
        fixedCharge: 125.5,
      }),
      {
        valid: true,
        unitsConsumed: 80.5,
        billableUnits: 60.5,
        energyCharge: 574.75,
        fixedCharge: 125.5,
        totalBill: 700.25,
      }
    );

    assert.deepEqual(
      calculateMeterUsage({
        previousReading: 500,
        currentReading: 525,
        ratePerUnit: 10,
        freeUnits: 50,
        fixedCharge: 100,
      }),
      {
        valid: true,
        unitsConsumed: 25,
        billableUnits: 0,
        energyCharge: 0,
        fixedCharge: 100,
        totalBill: 100,
      }
    );
  });

  test('splitUtilityBill returns unallocatedAmount when occupants are empty, non-array, or invalid', () => {
    assert.deepEqual(splitUtilityBill({ totalAmount: 900, occupants: [] }), {
      totalAmount: 900,
      shares: [],
      unallocatedAmount: 900,
    });

    assert.deepEqual(splitUtilityBill({ totalAmount: 450, occupants: null }), {
      totalAmount: 450,
      shares: [],
      unallocatedAmount: 450,
    });

    assert.deepEqual(
      splitUtilityBill({
        totalAmount: 300,
        occupants: [null, 't1', ['t2'], { tenantId: '   ' }, { id: '' }],
      }),
      {
        totalAmount: 300,
        shares: [],
        unallocatedAmount: 300,
      }
    );
  });

  test('splitUtilityBill splits equally and distributes remainder cents to first occupants', () => {
    const result = splitUtilityBill({
      totalAmount: 100,
      occupants: [{ tenantId: ' t1 ' }, { id: 't2' }, { tenantId: 't3' }],
    });

    assert.deepEqual(result, {
      totalAmount: 100,
      shares: [
        { tenantId: 't1', weight: 1, shareAmount: 33.34 },
        { tenantId: 't2', weight: 1, shareAmount: 33.33 },
        { tenantId: 't3', weight: 1, shareAmount: 33.33 },
      ],
      unallocatedAmount: 0,
    });

    const sumShares = result.shares.reduce((sum, s) => sum + s.shareAmount, 0);
    assert.equal(Number(sumShares.toFixed(2)), 100);
  });

  test('splitUtilityBill splits proportionally by daysStayed, skips 0-day occupants for remainders, and handles all-zero weights', () => {
    const proRata = splitUtilityBill({
      totalAmount: 100,
      occupants: [
        { tenantId: 't0', daysStayed: 0 },
        { tenantId: 't1', daysStayed: 10 },
        { tenantId: 't2', daysStayed: 20 },
      ],
    });

    assert.deepEqual(proRata, {
      totalAmount: 100,
      shares: [
        { tenantId: 't0', weight: 0, shareAmount: 0 },
        { tenantId: 't1', weight: 10, shareAmount: 33.34 },
        { tenantId: 't2', weight: 20, shareAmount: 66.66 },
      ],
      unallocatedAmount: 0,
    });

    const allZero = splitUtilityBill({
      totalAmount: 250,
      occupants: [
        { tenantId: 't1', daysStayed: 0 },
        { tenantId: 't2', daysStayed: 0 },
      ],
    });

    assert.deepEqual(allZero, {
      totalAmount: 250,
      shares: [
        { tenantId: 't1', weight: 0, shareAmount: 0 },
        { tenantId: 't2', weight: 0, shareAmount: 0 },
      ],
      unallocatedAmount: 250,
    });
  });
});
