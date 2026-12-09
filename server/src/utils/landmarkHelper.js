import { isValidCoordinates, calculateDistanceKm } from './geoUtils.js';

export const VALID_LANDMARK_CATEGORIES = [
  'college',
  'tech_park',
  'metro',
  'bus_stop',
  'hospital',
  'market',
  'other',
];

const parseNonNegativeDistance = (value) => {
  if (typeof value !== 'number' && (typeof value !== 'string' || value.trim() === '')) {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Number(num.toFixed(2)) : null;
};

/**
 * Normalizes, computes distances for, and sorts nearby landmarks ascending by distanceKm.
 */
export const normalizeLandmarks = (landmarks = [], propertyCoords = null) => {
  if (!Array.isArray(landmarks)) {
    return [];
  }

  const hasValidPropertyCoords = isValidCoordinates(propertyCoords);
  const normalized = [];

  for (const entry of landmarks) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      continue;
    }

    const name = typeof entry.name === 'string' ? entry.name.trim() : '';
    if (!name) {
      continue;
    }

    const rawCategory =
      typeof entry.category === 'string' ? entry.category.trim().toLowerCase() : '';
    const category = VALID_LANDMARK_CATEGORIES.includes(rawCategory) ? rawCategory : 'other';

    let distanceKm = null;
    if (hasValidPropertyCoords && isValidCoordinates(entry.coordinates)) {
      distanceKm = calculateDistanceKm(propertyCoords, entry.coordinates);
    } else {
      distanceKm = parseNonNegativeDistance(entry.distanceKm);
    }

    normalized.push({
      name,
      category,
      distanceKm,
    });
  }

  return normalized.sort((a, b) => {
    if (a.distanceKm === null && b.distanceKm === null) return 0;
    if (a.distanceKm === null) return 1;
    if (b.distanceKm === null) return -1;
    return a.distanceKm - b.distanceKm;
  });
};

/**
 * Formats a landmark into a concise display badge string with meters or kilometers.
 */
export const formatLandmarkBadge = (landmark) => {
  if (!landmark || !landmark.name) {
    return '';
  }

  const name = String(landmark.name).trim();
  if (!name) {
    return '';
  }

  if (
    typeof landmark.distanceKm !== 'number' ||
    !Number.isFinite(landmark.distanceKm) ||
    landmark.distanceKm < 0
  ) {
    return name;
  }

  if (landmark.distanceKm < 1) {
    return `${name} (${Math.round(landmark.distanceKm * 1000)} m)`;
  }

  return `${name} (${Number(landmark.distanceKm.toFixed(1))} km)`;
};
