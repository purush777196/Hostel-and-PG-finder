export const VALID_DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

export const MEAL_SLOTS = ['breakfast', 'lunch', 'snacks', 'dinner'];

const isPlainObject = (value) =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const normalizeMealItems = (value) => {
  if (Array.isArray(value)) {
    return value
      .filter((item) => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
};

const isValidSlotValue = (value) =>
  typeof value === 'string' ||
  (Array.isArray(value) && value.every((item) => typeof item === 'string'));

/**
 * Normalizes a weekly menu object into canonical lowercase days and meal slot string arrays.
 */
export const normalizeWeeklyMenu = (rawMenu = {}) => {
  const dayInputs = {};

  if (isPlainObject(rawMenu)) {
    for (const [dayKey, dayValue] of Object.entries(rawMenu)) {
      const normalizedDay = dayKey.toLowerCase();
      if (VALID_DAYS.includes(normalizedDay)) {
        dayInputs[normalizedDay] = dayValue;
      }
    }
  }

  const normalized = {};
  for (const day of VALID_DAYS) {
    const dayData = isPlainObject(dayInputs[day]) ? dayInputs[day] : {};
    const daySlots = {};
    for (const slot of MEAL_SLOTS) {
      daySlots[slot] = normalizeMealItems(dayData[slot]);
    }
    normalized[day] = daySlots;
  }

  return normalized;
};

/**
 * Validates weekly menu structure, day keys, meal slots, and item value types.
 */
export const validateWeeklyMenu = (menu) => {
  const errors = [];

  if (!isPlainObject(menu)) {
    errors.push('Weekly menu must be a valid object');
    return { valid: false, errors };
  }

  for (const [rawDayKey, dayValue] of Object.entries(menu)) {
    const normalizedDay = rawDayKey.toLowerCase();
    if (!VALID_DAYS.includes(normalizedDay)) {
      errors.push(`Invalid day key "${rawDayKey}"`);
      continue;
    }

    if (!isPlainObject(dayValue)) {
      errors.push(`Menu for "${rawDayKey}" must be an object`);
      continue;
    }

    for (const [slotKey, slotValue] of Object.entries(dayValue)) {
      if (!MEAL_SLOTS.includes(slotKey)) {
        errors.push(`Invalid meal slot "${slotKey}" for ${normalizedDay}`);
        continue;
      }

      if (!isValidSlotValue(slotValue)) {
        errors.push(
          `Meal slot "${slotKey}" for ${normalizedDay} must be a string or an array of strings`
        );
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

/**
 * Computes summary counts and daily breakfast/dinner coverage for a weekly menu.
 */
export const summarizeWeeklyMenu = (menu) => {
  const normalized = normalizeWeeklyMenu(menu);

  let configuredDays = 0;
  let totalMealsCount = 0;
  let breakfastDays = 0;
  let dinnerDays = 0;

  for (const day of VALID_DAYS) {
    const dayMenu = normalized[day];
    let dayHasMeal = false;

    for (const slot of MEAL_SLOTS) {
      if (dayMenu[slot].length > 0) {
        totalMealsCount += 1;
        dayHasMeal = true;
      }
    }

    if (dayHasMeal) configuredDays += 1;
    if (dayMenu.breakfast.length > 0) breakfastDays += 1;
    if (dayMenu.dinner.length > 0) dinnerDays += 1;
  }

  return {
    configuredDays,
    totalMealsCount,
    hasDailyBreakfast: breakfastDays === VALID_DAYS.length,
    hasDailyDinner: dinnerDays === VALID_DAYS.length,
  };
};
