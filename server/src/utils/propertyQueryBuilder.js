const VALID_GENDER_TYPES = ['boys', 'girls', 'co-ed'];
const VALID_STATUSES = ['draft', 'active', 'paused'];

const SORT_OPTIONS = {
  price_asc: { startingRent: 1, createdAt: -1 },
  price_desc: { startingRent: -1, createdAt: -1 },
  rating: { averageRating: -1, createdAt: -1 },
  newest: { createdAt: -1 },
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseNonNegativeNumber = (value) => {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : null;
};

const parseAmenitiesList = (amenities) => {
  if (Array.isArray(amenities)) {
    return amenities.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof amenities === 'string') {
    return amenities
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

/**
 * Builds a MongoDB filter object from property search/list query parameters.
 */
export const buildPropertyFilterQuery = (queryParams = {}, options = { publicOnly: true }) => {
  const params = queryParams || {};
  const { publicOnly = true, status, isApproved } = options || {};
  const filter = {};

  if (publicOnly) {
    filter.status = status ?? 'active';
    filter.isApproved = isApproved !== undefined ? isApproved : true;
  } else if (VALID_STATUSES.includes(params.status)) {
    filter.status = params.status;
  }

  if (typeof params.city === 'string' && params.city.trim()) {
    filter['location.city'] = new RegExp(escapeRegex(params.city.trim()), 'i');
  }

  if (VALID_GENDER_TYPES.includes(params.genderType)) {
    filter.genderType = params.genderType;
  }

  const minRent = parseNonNegativeNumber(params.minRent);
  const maxRent = parseNonNegativeNumber(params.maxRent);
  if (minRent !== null || maxRent !== null) {
    const rentRange = {};
    if (minRent !== null) rentRange.$gte = minRent;
    if (maxRent !== null) rentRange.$lte = maxRent;
    filter.rooms = { $elemMatch: { monthlyRent: rentRange } };
  }

  const amenitiesList = parseAmenitiesList(params.amenities);
  if (amenitiesList.length > 0) {
    filter.amenities = { $all: amenitiesList };
  }

  return filter;
};

/**
 * Maps a sort key to a Mongoose sort specification object.
 */
export const buildPropertySortOption = (sortBy) =>
  Object.hasOwn(SORT_OPTIONS, sortBy) ? SORT_OPTIONS[sortBy] : SORT_OPTIONS.newest;
