import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_MEAL_SLOTS,
  MEAL_START_HOURS_UTC,
  canOptOutOfMeal,
  summarizeMealHeadcount,
  calculateMessRebate,
} from '../src/utils/messAttendanceHelper.js';

describe('messAttendanceHelper Utility', () => {
  test('exports expected meal slot constants and UTC start hours', () => {
    assert.deepEqual(VALID_MEAL_SLOTS, ['breakfast', 'lunch', 'dinner']);
    assert.deepEqual(MEAL_START_HOURS_UTC, {
      breakfast: 8,
      lunch: 13,
      dinner: 20,
    });
  });

  test('canOptOutOfMeal rejects invalid meal dates, reference timestamps, and meal slots', () => {
    assert.deepEqual(canOptOutOfMeal({ mealSlot: 'lunch' }), {
      valid: false,
      error: 'Valid meal date is required',
    });
    assert.deepEqual(
      canOptOutOfMeal({ mealDate: 'invalid-date', mealSlot: 'lunch' }),
      {
        valid: false,
        error: 'Valid meal date is required',
      }
    );
    assert.deepEqual(
      canOptOutOfMeal({ mealDate: '2026-12-15', mealSlot: 'lunch' }, 'invalid-now'),
      {
        valid: false,
        error: 'Valid meal date is required',
      }
    );

    assert.deepEqual(canOptOutOfMeal({ mealDate: '2026-12-15' }), {
      valid: false,
      error: 'Invalid meal slot',
    });
    assert.deepEqual(
      canOptOutOfMeal({ mealDate: '2026-12-15', mealSlot: 'snacks' }),
      {
        valid: false,
        error: 'Invalid meal slot',
      }
    );
  });

  test('canOptOutOfMeal computes UTC cutoff deadlines and evaluates allowed before/at/after cutoff', () => {
    assert.deepEqual(
      canOptOutOfMeal(
        { mealDate: '2026-12-15', mealSlot: ' BREAKFAST ', cutoffHoursBefore: 2 },
        new Date('2026-12-15T06:00:00Z')
      ),
      {
        valid: true,
        allowed: true,
        mealSlot: 'breakfast',
        cutoffDeadline: '2026-12-15T06:00:00.000Z',
      }
    );

    assert.deepEqual(
      canOptOutOfMeal(
        { mealDate: '2026-12-15', mealSlot: 'Lunch', cutoffHoursBefore: 3 },
        new Date('2026-12-15T10:00:01Z')
      ),
      {
        valid: true,
        allowed: false,
        mealSlot: 'lunch',
        cutoffDeadline: '2026-12-15T10:00:00.000Z',
      }
    );

    assert.deepEqual(
      canOptOutOfMeal(
        { mealDate: '2026-12-15', mealSlot: 'DINNER', cutoffHoursBefore: 2 },
        new Date('2026-12-15T17:30:00Z')
      ),
      {
        valid: true,
        allowed: true,
        mealSlot: 'dinner',
        cutoffDeadline: '2026-12-15T18:00:00.000Z',
      }
    );
  });

  test('summarizeMealHeadcount validates inputs and computes deduplicated, clamped headcount', () => {
    assert.deepEqual(summarizeMealHeadcount({ mealSlot: 'lunch' }), {
      valid: false,
      error: 'Valid target date is required',
    });
    assert.deepEqual(
      summarizeMealHeadcount({ targetDate: 'invalid-date', mealSlot: 'lunch' }),
      {
        valid: false,
        error: 'Valid target date is required',
      }
    );
    assert.deepEqual(
      summarizeMealHeadcount({ targetDate: '2026-12-15', mealSlot: 'brunch' }),
      {
        valid: false,
        error: 'Invalid meal slot',
      }
    );

    const summary = summarizeMealHeadcount({
      totalActiveResidents: 10,
      targetDate: '2026-12-15',
      mealSlot: ' Lunch ',
      optOuts: [
        { tenantId: 't1', mealSlot: 'lunch', mealDate: '2026-12-15T05:00:00Z' },
        { id: 't1', mealSlot: 'LUNCH', mealDate: '2026-12-15T06:00:00Z' },
        { id: ' t2 ', mealSlot: 'lunch', mealDate: '2026-12-15' },
        { tenantId: 't3', mealSlot: 'dinner', mealDate: '2026-12-15' },
        { tenantId: 't4', mealSlot: 'lunch', mealDate: '2026-12-16' },
        { tenantId: '   ', mealSlot: 'lunch', mealDate: '2026-12-15' },
        null,
        'invalid',
      ],
    });

    assert.deepEqual(summary, {
      valid: true,
      date: '2026-12-15',
      mealSlot: 'lunch',
      totalActiveResidents: 10,
      optedOutCount: 2,
      expectedMeals: 8,
    });

    const clamped = summarizeMealHeadcount({
      totalActiveResidents: 1,
      targetDate: '2026-12-15',
      mealSlot: 'dinner',
      optOuts: [
        { tenantId: 't1', mealSlot: 'dinner', mealDate: '2026-12-15' },
        { tenantId: 't2', mealSlot: 'dinner', mealDate: '2026-12-15' },
      ],
    });

    assert.equal(clamped.optedOutCount, 1);
    assert.equal(clamped.expectedMeals, 0);
  });

  test('calculateMessRebate computes default/custom rebates, caps at maxRebateMeals, and supports uncapped or invalid inputs', () => {
    assert.deepEqual(calculateMessRebate({ skippedMealsCount: 12 }), {
      skippedMealsCount: 12,
      eligibleMeals: 12,
      rebateAmount: 480,
    });

    assert.deepEqual(
      calculateMessRebate({
        skippedMealsCount: 35,
        rebatePerMeal: 45.25,
        maxRebateMeals: 30,
      }),
      {
        skippedMealsCount: 35,
        eligibleMeals: 30,
        rebateAmount: 1357.5,
      }
    );

    assert.deepEqual(
      calculateMessRebate({
        skippedMealsCount: 40,
        rebatePerMeal: 35,
        maxRebateMeals: null,
      }),
      {
        skippedMealsCount: 40,
        eligibleMeals: 40,
        rebateAmount: 1400,
      }
    );

    assert.deepEqual(
      calculateMessRebate({
        skippedMealsCount: -5,
        rebatePerMeal: -20,
        maxRebateMeals: 10,
      }),
      {
        skippedMealsCount: 0,
        eligibleMeals: 0,
        rebateAmount: 0,
      }
    );

    assert.deepEqual(calculateMessRebate(), {
      skippedMealsCount: 0,
      eligibleMeals: 0,
      rebateAmount: 0,
    });
  });
});
