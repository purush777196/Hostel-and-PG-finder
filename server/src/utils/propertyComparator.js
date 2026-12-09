export const MAX_COMPARISON_ITEMS = 4;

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

const toNonNegativeFloor = (value) => {
  const num = parseFiniteNumber(value);
  return num !== null && num > 0 ? Math.floor(num) : 0;
};

const normalizeComparisonItem = (prop) => {
  const rooms = Array.isArray(prop.rooms) ? prop.rooms : [];

  let startingRent = null;
  let totalAvailableBeds = 0;

  for (const room of rooms) {
    if (!room || typeof room !== 'object') {
      continue;
    }

    const rent = parseFiniteNumber(room.monthlyRent);
    if (rent !== null && rent >= 0) {
      startingRent = startingRent === null ? rent : Math.min(startingRent, rent);
    }

    const roomTotal = toNonNegativeFloor(room.totalBeds);
    const roomAvailable = Math.min(roomTotal, toNonNegativeFloor(room.availableBeds));
    totalAvailableBeds += roomAvailable;
  }

  const rawRating = parseFiniteNumber(prop.averageRating ?? prop.rating ?? 0);
  const averageRating =
    rawRating !== null && rawRating >= 0 && rawRating <= 5
      ? Number(rawRating.toFixed(1))
      : 0;

  return {
    id: String(prop._id ?? prop.id ?? '').trim(),
    name:
      typeof prop.name === 'string' && prop.name.trim() ? prop.name.trim() : 'Unnamed PG',
    city: typeof prop.location?.city === 'string' ? prop.location.city.trim() : '',
    startingRent,
    totalAvailableBeds,
    averageRating,
    isVerified: prop.verificationStatus === 'verified',
    amenitiesCount: Array.isArray(prop.amenities) ? prop.amenities.length : 0,
  };
};

/**
 * Builds a normalized side-by-side comparison matrix and best-value highlights
 * for up to MAX_COMPARISON_ITEMS properties.
 */
export const buildComparisonMatrix = (properties = []) => {
  const emptyHighlights = {
    lowestStartingRentId: null,
    highestRatedId: null,
    mostAvailableBedsId: null,
  };

  if (!Array.isArray(properties)) {
    return { items: [], highlights: emptyHighlights };
  }

  const items = properties
    .filter(isPlainObject)
    .slice(0, MAX_COMPARISON_ITEMS)
    .map(normalizeComparisonItem);

  let lowestRent = Infinity;
  let lowestStartingRentId = null;

  let highestRating = 0;
  let highestRatedId = null;

  let mostBeds = 0;
  let mostAvailableBedsId = null;

  for (const item of items) {
    if (!item.id) {
      continue;
    }

    if (item.startingRent !== null && item.startingRent < lowestRent) {
      lowestRent = item.startingRent;
      lowestStartingRentId = item.id;
    }

    if (item.averageRating > highestRating) {
      highestRating = item.averageRating;
      highestRatedId = item.id;
    }

    if (item.totalAvailableBeds > mostBeds) {
      mostBeds = item.totalAvailableBeds;
      mostAvailableBedsId = item.id;
    }
  }

  return {
    items,
    highlights: {
      lowestStartingRentId,
      highestRatedId,
      mostAvailableBedsId,
    },
  };
};
