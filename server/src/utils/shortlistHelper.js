const isPlainObject = (value) =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const parseFiniteNumber = (value) => {
  if (
    value === null ||
    value === undefined ||
    typeof value === 'boolean' ||
    typeof value === 'object' ||
    (typeof value === 'string' && value.trim() === '')
  ) {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

const parsePositiveNumber = (value) => {
  const num = parseFiniteNumber(value);
  return num !== null && num > 0 ? num : null;
};

const toNonNegativeFloor = (value) => {
  const num = parseFiniteNumber(value);
  return num !== null && num > 0 ? Math.floor(num) : 0;
};

/**
 * Toggles a property ID inside a shortlist array while normalizing and deduplicating IDs.
 */
export const toggleShortlistId = (currentIds = [], propertyId) => {
  const seen = new Set();
  const normalizedIds = [];

  if (Array.isArray(currentIds)) {
    for (const entry of currentIds) {
      const id = String(entry ?? '').trim();
      if (!id || seen.has(id)) {
        continue;
      }
      seen.add(id);
      normalizedIds.push(id);
    }
  }

  const targetId = String(propertyId ?? '').trim();
  if (!targetId) {
    return { ids: normalizedIds, added: false };
  }

  if (seen.has(targetId)) {
    return {
      ids: normalizedIds.filter((id) => id !== targetId),
      added: false,
    };
  }

  return {
    ids: [...normalizedIds, targetId],
    added: true,
  };
};

/**
 * Evaluates price drops, target budget fit, and bed availability for a saved PG listing.
 */
export const evaluateSavedListingAlert = (savedEntry = {}, currentProperty = {}) => {
  const saved = isPlainObject(savedEntry) ? savedEntry : {};
  const property = isPlainObject(currentProperty) ? currentProperty : {};

  const savedRent = parsePositiveNumber(saved.savedRent);
  const targetBudget = parsePositiveNumber(saved.targetBudget);
  const rooms = Array.isArray(property.rooms) ? property.rooms : [];

  let currentStartingRent = null;
  let totalAvailableBeds = 0;

  for (const room of rooms) {
    if (!room || typeof room !== 'object') {
      continue;
    }

    const rent = parseFiniteNumber(room.monthlyRent);
    if (rent !== null && rent >= 0) {
      currentStartingRent =
        currentStartingRent === null ? rent : Math.min(currentStartingRent, rent);
    }

    const roomTotal = toNonNegativeFloor(room.totalBeds);
    const roomAvailable = Math.min(roomTotal, toNonNegativeFloor(room.availableBeds));
    totalAvailableBeds += roomAvailable;
  }

  const priceDropAmount =
    savedRent !== null && currentStartingRent !== null && currentStartingRent < savedRent
      ? Number((savedRent - currentStartingRent).toFixed(2))
      : 0;

  const hasPriceDrop = priceDropAmount > 0;
  const withinTargetBudget =
    targetBudget !== null && currentStartingRent !== null
      ? currentStartingRent <= targetBudget
      : false;

  return {
    currentStartingRent,
    hasPriceDrop,
    priceDropAmount,
    withinTargetBudget,
    hasAvailableBeds: totalAvailableBeds > 0,
  };
};
