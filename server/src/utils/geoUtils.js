const EARTH_RADIUS_KM = 6371;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

/**
 * Validates that coords is an object with finite numeric lat (-90..90) and lng (-180..180).
 */
export const isValidCoordinates = (coords) => {
  if (!coords || typeof coords !== 'object' || Array.isArray(coords)) {
    return false;
  }

  const { lat, lng } = coords;
  return (
    typeof lat === 'number' &&
    Number.isFinite(lat) &&
    lat >= -90 &&
    lat <= 90 &&
    typeof lng === 'number' &&
    Number.isFinite(lng) &&
    lng >= -180 &&
    lng <= 180
  );
};

/**
 * Calculates the great-circle distance in kilometers between two coordinate points
 * using the Haversine formula, rounded to 2 decimal places.
 */
export const calculateDistanceKm = (pointA, pointB) => {
  if (!isValidCoordinates(pointA) || !isValidCoordinates(pointB)) {
    return null;
  }

  const dLat = toRadians(pointB.lat - pointA.lat);
  const dLng = toRadians(pointB.lng - pointA.lng);
  const lat1 = toRadians(pointA.lat);
  const lat2 = toRadians(pointB.lat);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Number((EARTH_RADIUS_KM * c).toFixed(2));
};
