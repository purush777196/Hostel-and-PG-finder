import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_DAYS,
  MEAL_SLOTS,
  normalizeWeeklyMenu,
  validateWeeklyMenu,
  summarizeWeeklyMenu,
} from '../src/utils/foodMenuHelper.js';

describe('foodMenuHelper Utility', () => {
  test('normalizeWeeklyMenu normalizes mixed-case days, ignores unknown keys, and trims items', () => {
    const normalized = normalizeWeeklyMenu({
      Monday: {
        breakfast: [' Idli ', '', 'Sambar'],
        lunch: 'Rice, Dal, ',
      },
      SUNDAY: {
        dinner: ' Chapati , Paneer ',
      },
      Funday: {
        breakfast: 'Pancakes',
      },
    });

    assert.deepEqual(Object.keys(normalized), VALID_DAYS);
    assert.deepEqual(Object.keys(normalized.monday), MEAL_SLOTS);
    assert.deepEqual(normalized.monday, {
      breakfast: ['Idli', 'Sambar'],
      lunch: ['Rice', 'Dal'],
      snacks: [],
      dinner: [],
    });
    assert.deepEqual(normalized.sunday, {
      breakfast: [],
      lunch: [],
      snacks: [],
      dinner: ['Chapati', 'Paneer'],
    });
    assert.equal(Object.hasOwn(normalized, 'Funday'), false);
    assert.equal(Object.hasOwn(normalized, 'funday'), false);
  });

  test('normalizeWeeklyMenu safely handles undefined, null, and array inputs', () => {
    for (const input of [undefined, null, []]) {
      const normalized = normalizeWeeklyMenu(input);
      assert.deepEqual(Object.keys(normalized), VALID_DAYS);
      for (const day of VALID_DAYS) {
        assert.deepEqual(normalized[day], {
          breakfast: [],
          lunch: [],
          snacks: [],
          dinner: [],
        });
      }
    }
  });

  test('validateWeeklyMenu accepts valid menus and rejects invalid structures and values', () => {
    assert.deepEqual(
      validateWeeklyMenu({
        Monday: { breakfast: 'Poha, Tea', lunch: ['Rice', 'Sambar'] },
        friday: { dinner: 'Roti, Dal' },
      }),
      { valid: true, errors: [] }
    );

    const nullRes = validateWeeklyMenu(null);
    assert.equal(nullRes.valid, false);
    assert.ok(nullRes.errors.some((err) => /valid object/i.test(err)));

    const arrayRes = validateWeeklyMenu([]);
    assert.equal(arrayRes.valid, false);
    assert.ok(arrayRes.errors.some((err) => /valid object/i.test(err)));

    const invalidEntriesRes = validateWeeklyMenu({
      Funday: { breakfast: 'Idli' },
      monday: { brunch: 'Sandwich', breakfast: 123 },
    });
    assert.equal(invalidEntriesRes.valid, false);
    assert.ok(invalidEntriesRes.errors.some((err) => /Invalid day key/i.test(err)));
    assert.ok(invalidEntriesRes.errors.some((err) => /Invalid meal slot/i.test(err)));
    assert.ok(invalidEntriesRes.errors.some((err) => /string or an array of strings/i.test(err)));
  });

  test('summarizeWeeklyMenu computes counts and daily coverage across empty, partial, and full menus', () => {
    assert.deepEqual(summarizeWeeklyMenu({}), {
      configuredDays: 0,
      totalMealsCount: 0,
      hasDailyBreakfast: false,
      hasDailyDinner: false,
    });

    assert.deepEqual(
      summarizeWeeklyMenu({
        monday: { breakfast: 'Idli', lunch: 'Meals' },
        tuesday: { dinner: 'Roti' },
      }),
      {
        configuredDays: 2,
        totalMealsCount: 3,
        hasDailyBreakfast: false,
        hasDailyDinner: false,
      }
    );

    const fullWeek = {};
    for (const day of VALID_DAYS) {
      fullWeek[day] = {
        breakfast: 'Poha',
        lunch: 'Thali',
        snacks: 'Tea',
        dinner: 'Roti',
      };
    }

    assert.deepEqual(summarizeWeeklyMenu(fullWeek), {
      configuredDays: 7,
      totalMealsCount: 28,
      hasDailyBreakfast: true,
      hasDailyDinner: true,
    });
  });
});
