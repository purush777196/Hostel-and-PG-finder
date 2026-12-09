export const VALID_MEAL_SLOTS = ['breakfast', 'lunch', 'dinner'];

export const MEAL_START_HOURS_UTC = {
  breakfast: 8,
  lunch: 13,
  dinner: 20,
};

const MS_PER_HOUR = 3600000;

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function toUtcDayKey(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Determine whether a resident can still opt out of a specific meal slot before the cutoff window.
 */
export function canOptOutOfMeal(options = {}, now = new Date()) {
  const safeOptions = isPlainObject(options) ? options : {};
  const { mealDate, mealSlot, cutoffHoursBefore = 2 } = safeOptions;

  const parsedDate = new Date(mealDate);
  const refNow = new Date(now);
  if (
    !mealDate ||
    typeof mealDate === 'boolean' ||
    Number.isNaN(parsedDate.getTime()) ||
    Number.isNaN(refNow.getTime())
  ) {
    return { valid: false, error: 'Valid meal date is required' };
  }

  const slot = String(mealSlot ?? '').trim().toLowerCase();
  if (!VALID_MEAL_SLOTS.includes(slot)) {
    return { valid: false, error: 'Invalid meal slot' };
  }

  const cutoff = Math.max(0, Math.floor(Number(cutoffHoursBefore) || 0));
  const mealStartMs = Date.UTC(
    parsedDate.getUTCFullYear(),
    parsedDate.getUTCMonth(),
    parsedDate.getUTCDate(),
    MEAL_START_HOURS_UTC[slot],
    0,
    0,
    0
  );
  const cutoffDeadlineMs = mealStartMs - cutoff * MS_PER_HOUR;

  return {
    valid: true,
    allowed: refNow.getTime() <= cutoffDeadlineMs,
    mealSlot: slot,
    cutoffDeadline: new Date(cutoffDeadlineMs).toISOString(),
  };
}

/**
 * Summarize opted-out residents and expected meals for a given date and meal slot.
 */
export function summarizeMealHeadcount(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const { totalActiveResidents = 0, optOuts = [], targetDate, mealSlot } = safeOptions;

  const parsedTarget = new Date(targetDate);
  if (!targetDate || typeof targetDate === 'boolean' || Number.isNaN(parsedTarget.getTime())) {
    return { valid: false, error: 'Valid target date is required' };
  }

  const slot = String(mealSlot ?? '').trim().toLowerCase();
  if (!VALID_MEAL_SLOTS.includes(slot)) {
    return { valid: false, error: 'Invalid meal slot' };
  }

  const totalResidents = Math.max(0, Math.floor(Number(totalActiveResidents) || 0));
  const targetDayKey = toUtcDayKey(parsedTarget);

  const uniqueTenantIds = new Set();
  for (const item of Array.isArray(optOuts) ? optOuts : []) {
    if (!isPlainObject(item)) {
      continue;
    }

    const tenantId = String(item.tenantId ?? item.id ?? '').trim();
    if (!tenantId) {
      continue;
    }

    const itemSlot = String(item.mealSlot ?? '').trim().toLowerCase();
    if (itemSlot !== slot || !item.mealDate || typeof item.mealDate === 'boolean') {
      continue;
    }

    const itemDate = new Date(item.mealDate);
    if (!Number.isNaN(itemDate.getTime()) && toUtcDayKey(itemDate) === targetDayKey) {
      uniqueTenantIds.add(tenantId);
    }
  }

  const optedOutCount = Math.min(totalResidents, uniqueTenantIds.size);
  const expectedMeals = Math.max(0, totalResidents - optedOutCount);

  return {
    valid: true,
    date: targetDayKey,
    mealSlot: slot,
    totalActiveResidents: totalResidents,
    optedOutCount,
    expectedMeals,
  };
}

/**
 * Calculate monthly mess rebate amount for skipped meals subject to a meal cap.
 */
export function calculateMessRebate(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const { skippedMealsCount = 0, rebatePerMeal = 40, maxRebateMeals = 30 } = safeOptions;

  const skipped = Math.max(0, Math.floor(Number(skippedMealsCount) || 0));
  const rate = Math.max(0, Number(rebatePerMeal) || 0);
  const cap =
    maxRebateMeals === null || maxRebateMeals === undefined
      ? Infinity
      : Math.max(0, Math.floor(Number(maxRebateMeals) || 0));

  const eligibleMeals = Math.min(skipped, cap);
  const rebateAmount = Number((eligibleMeals * rate).toFixed(2));

  return {
    skippedMealsCount: skipped,
    eligibleMeals,
    rebateAmount,
  };
}
