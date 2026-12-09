import { isValidCoordinates } from '../utils/geoUtils.js';

const VALID_GENDER_TYPES = ['boys', 'girls', 'co-ed'];
const VALID_STATUSES = ['draft', 'active', 'paused'];

const parseStructuredValue = (value) => {
  if (typeof value !== 'string') {
    return { ok: true, value };
  }

  try {
    return { ok: true, value: JSON.parse(value.trim()) };
  } catch {
    return { ok: false, value: null };
  }
};

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

const hasFiniteNumber = (value) =>
  value !== undefined && value !== null && value !== '' && Number.isFinite(Number(value));

const validateRooms = (rawRooms, errors) => {
  const parsed = parseStructuredValue(rawRooms);
  if (!parsed.ok || !Array.isArray(parsed.value)) {
    errors.push('rooms must be a valid array');
    return;
  }

  parsed.value.forEach((room, index) => {
    if (!room || typeof room !== 'object' || Array.isArray(room)) {
      errors.push(`rooms[${index}] must be an object`);
      return;
    }

    const monthlyRentValid = hasFiniteNumber(room.monthlyRent) && Number(room.monthlyRent) >= 0;
    if (!monthlyRentValid) {
      errors.push(`rooms[${index}].monthlyRent must be >= 0`);
    }

    const totalBedsValid = hasFiniteNumber(room.totalBeds) && Number(room.totalBeds) >= 1;
    if (!totalBedsValid) {
      errors.push(`rooms[${index}].totalBeds must be >= 1`);
    }

    const availableBedsValid =
      hasFiniteNumber(room.availableBeds) && Number(room.availableBeds) >= 0;
    if (!availableBedsValid) {
      errors.push(`rooms[${index}].availableBeds must be >= 0`);
    } else if (totalBedsValid && Number(room.availableBeds) > Number(room.totalBeds)) {
      errors.push(`rooms[${index}].availableBeds cannot exceed totalBeds`);
    }
  });
};

const validateLocation = (rawLocation, requireCity, errors) => {
  if (rawLocation === undefined) {
    if (requireCity) {
      errors.push('location.city is required');
    }
    return;
  }

  const parsed = parseStructuredValue(rawLocation);
  if (!parsed.ok || !parsed.value || typeof parsed.value !== 'object' || Array.isArray(parsed.value)) {
    errors.push('location must be a valid object');
    return;
  }

  const { city, coordinates } = parsed.value;
  if (requireCity && !isNonEmptyString(city)) {
    errors.push('location.city is required');
  } else if (city !== undefined && !isNonEmptyString(city)) {
    errors.push('location.city cannot be empty');
  }

  if (coordinates !== undefined && coordinates !== null && !isValidCoordinates(coordinates)) {
    errors.push('location.coordinates must have valid lat (-90..90) and lng (-180..180)');
  }
};

/**
 * Validates incoming property creation and update payloads.
 */
export const validatePropertyPayload = (req, res, next) => {
  const body = req.body || {};
  const errors = [];
  const isDraft = body.status === 'draft';
  const requireFields = req.method === 'POST' && !isDraft;

  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    errors.push('status must be one of: draft, active, paused');
  }

  if (requireFields && !isNonEmptyString(body.name)) {
    errors.push('name is required');
  } else if (body.name !== undefined && !isNonEmptyString(body.name)) {
    errors.push('name cannot be empty');
  }

  if (requireFields && !VALID_GENDER_TYPES.includes(body.genderType)) {
    errors.push('genderType must be one of: boys, girls, co-ed');
  } else if (body.genderType !== undefined && !VALID_GENDER_TYPES.includes(body.genderType)) {
    errors.push('genderType must be one of: boys, girls, co-ed');
  }

  validateLocation(body.location, requireFields, errors);

  if (body.rooms !== undefined) {
    validateRooms(body.rooms, errors);
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
  }

  return next();
};

export default validatePropertyPayload;
