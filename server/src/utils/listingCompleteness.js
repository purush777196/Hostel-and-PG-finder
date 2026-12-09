export const COMPLETENESS_WEIGHTS = {
  basicInfo: 20,
  rooms: 25,
  photos: 15,
  amenities: 10,
  foodMenu: 10,
  landmarks: 10,
  verification: 10,
};

const isPlainObject = (value) =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const hasNonEmptyMealSlot = (slot) => {
  if (Array.isArray(slot)) {
    return slot.some((item) =>
      typeof item === 'string' ? item.trim().length > 0 : item !== null && item !== undefined
    );
  }
  return typeof slot === 'string' && slot.trim().length > 0;
};

const hasConfiguredFoodMenu = (menu) => {
  if (!isPlainObject(menu)) {
    return false;
  }

  return Object.values(menu).some(
    (dayObj) => isPlainObject(dayObj) && Object.values(dayObj).some(hasNonEmptyMealSlot)
  );
};

const getCompletenessTier = (score) => {
  if (score >= 90) return 'complete';
  if (score >= 70) return 'good';
  if (score >= 40) return 'basic';
  return 'draft';
};

/**
 * Calculates a 0-100 listing completeness score, tier, section breakdown, and missing sections.
 */
export const calculateListingCompleteness = (property = {}) => {
  const source = isPlainObject(property) ? property : {};

  const hasBasicInfo =
    typeof source.name === 'string' &&
    source.name.trim().length >= 3 &&
    typeof source.description === 'string' &&
    source.description.trim().length >= 20 &&
    typeof source.location?.city === 'string' &&
    source.location.city.trim().length > 0;

  const photoList = Array.isArray(source.images)
    ? source.images
    : Array.isArray(source.photos)
      ? source.photos
      : [];

  const amenityList = Array.isArray(source.amenities) ? source.amenities : [];

  const landmarkList = Array.isArray(source.nearbyLandmarks)
    ? source.nearbyLandmarks
    : Array.isArray(source.landmarks)
      ? source.landmarks
      : [];

  const verification =
    source.verificationStatus === 'verified'
      ? COMPLETENESS_WEIGHTS.verification
      : source.verificationStatus === 'pending' ||
          (Array.isArray(source.verificationDocs) && source.verificationDocs.length > 0)
        ? 5
        : 0;

  const breakdown = {
    basicInfo: hasBasicInfo ? COMPLETENESS_WEIGHTS.basicInfo : 0,
    rooms: Array.isArray(source.rooms) && source.rooms.length > 0 ? COMPLETENESS_WEIGHTS.rooms : 0,
    photos: photoList.length >= 3 ? COMPLETENESS_WEIGHTS.photos : photoList.length >= 1 ? 8 : 0,
    amenities:
      amenityList.length >= 3
        ? COMPLETENESS_WEIGHTS.amenities
        : amenityList.length >= 1
          ? 5
          : 0,
    foodMenu: hasConfiguredFoodMenu(source.weeklyMenu || source.foodMenu)
      ? COMPLETENESS_WEIGHTS.foodMenu
      : 0,
    landmarks: landmarkList.length >= 1 ? COMPLETENESS_WEIGHTS.landmarks : 0,
    verification,
  };

  const score = Object.values(breakdown).reduce((sum, points) => sum + points, 0);
  const missingSections = Object.keys(COMPLETENESS_WEIGHTS).filter(
    (section) => breakdown[section] === 0
  );

  return {
    score,
    tier: getCompletenessTier(score),
    breakdown,
    missingSections,
  };
};
