const isPlainObject = (value) =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const toFiniteNonNegative = (value) => {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : 0;
};

/**
 * Calculates bed occupancy counts, occupancy rate, and occupied/potential monthly revenue
 * for a single property.
 */
export const calculatePropertyOccupancy = (property = {}) => {
  const rooms =
    isPlainObject(property) && Array.isArray(property.rooms) ? property.rooms : [];

  let totalBeds = 0;
  let availableBeds = 0;
  let occupiedBeds = 0;
  let occupiedMonthlyRevenue = 0;
  let potentialMonthlyRevenue = 0;

  for (const room of rooms) {
    if (!isPlainObject(room)) {
      continue;
    }

    const roomTotal = Math.floor(toFiniteNonNegative(room.totalBeds));
    const roomAvailable = Math.min(
      roomTotal,
      Math.floor(toFiniteNonNegative(room.availableBeds))
    );
    const roomOccupied = roomTotal - roomAvailable;
    const rent = toFiniteNonNegative(room.monthlyRent);

    totalBeds += roomTotal;
    availableBeds += roomAvailable;
    occupiedBeds += roomOccupied;
    occupiedMonthlyRevenue += roomOccupied * rent;
    potentialMonthlyRevenue += roomTotal * rent;
  }

  const occupancyRate =
    totalBeds > 0 ? Number(((occupiedBeds / totalBeds) * 100).toFixed(1)) : 0;

  return {
    totalBeds,
    occupiedBeds,
    availableBeds,
    occupancyRate,
    occupiedMonthlyRevenue: Number(occupiedMonthlyRevenue.toFixed(2)),
    potentialMonthlyRevenue: Number(potentialMonthlyRevenue.toFixed(2)),
  };
};

/**
 * Aggregates occupancy and monthly revenue across all properties in an owner's portfolio.
 */
export const summarizeOwnerPortfolio = (properties = []) => {
  const validProperties = Array.isArray(properties)
    ? properties.filter(isPlainObject)
    : [];

  let verifiedProperties = 0;
  let totalBeds = 0;
  let occupiedBeds = 0;
  let availableBeds = 0;
  let occupiedMonthlyRevenue = 0;
  let potentialMonthlyRevenue = 0;

  for (const prop of validProperties) {
    if (prop.verificationStatus === 'verified') {
      verifiedProperties += 1;
    }

    const stats = calculatePropertyOccupancy(prop);
    totalBeds += stats.totalBeds;
    occupiedBeds += stats.occupiedBeds;
    availableBeds += stats.availableBeds;
    occupiedMonthlyRevenue += stats.occupiedMonthlyRevenue;
    potentialMonthlyRevenue += stats.potentialMonthlyRevenue;
  }

  const overallOccupancyRate =
    totalBeds > 0 ? Number(((occupiedBeds / totalBeds) * 100).toFixed(1)) : 0;

  return {
    totalProperties: validProperties.length,
    verifiedProperties,
    totalBeds,
    occupiedBeds,
    availableBeds,
    overallOccupancyRate,
    occupiedMonthlyRevenue: Number(occupiedMonthlyRevenue.toFixed(2)),
    potentialMonthlyRevenue: Number(potentialMonthlyRevenue.toFixed(2)),
  };
};
