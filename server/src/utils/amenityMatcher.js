export const STANDARD_AMENITIES = [
  'wifi',
  'ac',
  'power_backup',
  'laundry',
  'cctv',
  'attached_washroom',
  'food_included',
  'parking',
  'water_purifier',
  'geyser',
];

export const STANDARD_HOUSE_RULES = [
  'no_curfew',
  'guests_allowed',
  'veg_only',
  'no_smoking',
  'no_alcohol',
  'pets_allowed',
];

/**
 * Normalizes an array of amenity or rule strings into deduplicated lowercase underscore slugs.
 */
export const normalizeSlugList = (items = []) => {
  if (!Array.isArray(items)) {
    return [];
  }

  const seen = new Set();
  const result = [];

  for (const item of items) {
    if (typeof item !== 'string') {
      continue;
    }

    const slug = item.trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (!slug || seen.has(slug)) {
      continue;
    }

    seen.add(slug);
    result.push(slug);
  }

  return result;
};

/**
 * Computes amenity match percentage, matched slugs, and missing slugs against preferences.
 */
export const calculateAmenityMatch = (
  propertyAmenities = [],
  preferredAmenities = []
) => {
  const propertySet = new Set(normalizeSlugList(propertyAmenities));
  const preferred = normalizeSlugList(preferredAmenities);

  if (preferred.length === 0) {
    return {
      matchPercentage: 100,
      matched: [],
      missing: [],
    };
  }

  const matched = [];
  const missing = [];

  for (const slug of preferred) {
    if (propertySet.has(slug)) {
      matched.push(slug);
    } else {
      missing.push(slug);
    }
  }

  const matchPercentage = Math.round((matched.length / preferred.length) * 100);

  return {
    matchPercentage,
    matched,
    missing,
  };
};

/**
 * Checks whether all required house rules are satisfied by a property's house rules.
 */
export const checkHouseRulesCompatibility = (
  propertyRules = [],
  requiredRules = []
) => {
  const propertySet = new Set(normalizeSlugList(propertyRules));
  const required = normalizeSlugList(requiredRules);

  const unmetRules = required.filter((rule) => !propertySet.has(rule));

  return {
    compatible: unmetRules.length === 0,
    unmetRules,
  };
};
