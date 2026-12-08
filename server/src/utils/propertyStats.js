/**
 * Computes bed, occupancy, starting rent, and estimated monthly revenue metrics
 * for a single property document.
 */
export const calculatePropertyMetrics = (property) => {
  const rooms = Array.isArray(property?.rooms) ? property.rooms : [];

  let totalBeds = 0;
  let availableBeds = 0;
  let estimatedMonthlyRevenue = 0;
  let startingRent = rooms.length > 0 ? Infinity : 0;

  for (const room of rooms) {
    const roomTotal = Number(room.totalBeds || 0);
    const roomAvailable = Number(room.availableBeds || 0);
    const roomOccupied = Math.max(0, roomTotal - roomAvailable);
    const rent = Number(room.monthlyRent || 0);

    totalBeds += roomTotal;
    availableBeds += roomAvailable;
    estimatedMonthlyRevenue += roomOccupied * rent;
    if (rent < startingRent) {
      startingRent = rent;
    }
  }

  const occupiedBeds = Math.max(0, totalBeds - availableBeds);
  const occupancyRate =
    totalBeds > 0 ? Number(((occupiedBeds / totalBeds) * 100).toFixed(1)) : 0;

  return {
    totalBeds,
    availableBeds,
    occupiedBeds,
    occupancyRate,
    startingRent,
    estimatedMonthlyRevenue,
  };
};

/**
 * Aggregates status counts, bed occupancy, and estimated monthly revenue across
 * an owner's property listings.
 */
export const aggregateOwnerAnalytics = (properties = []) => {
  const list = Array.isArray(properties) ? properties : [];

  let activeListings = 0;
  let pausedListings = 0;
  let draftListings = 0;
  let totalBeds = 0;
  let occupiedBeds = 0;
  let estimatedMonthlyRevenue = 0;

  const propertyBreakdown = list.map((prop) => {
    const propStatus = prop.status || 'active';
    if (propStatus === 'active') activeListings += 1;
    else if (propStatus === 'paused') pausedListings += 1;
    else if (propStatus === 'draft') draftListings += 1;

    const metrics = calculatePropertyMetrics(prop);

    totalBeds += metrics.totalBeds;
    occupiedBeds += metrics.occupiedBeds;
    estimatedMonthlyRevenue += metrics.estimatedMonthlyRevenue;

    return {
      _id: prop._id,
      name: prop.name,
      status: propStatus,
      isApproved: Boolean(prop.isApproved),
      totalBeds: metrics.totalBeds,
      availableBeds: metrics.availableBeds,
      occupiedBeds: metrics.occupiedBeds,
      occupancyRate: metrics.occupancyRate,
      estimatedMonthlyRevenue: metrics.estimatedMonthlyRevenue,
    };
  });

  const occupancyRate =
    totalBeds > 0 ? Number(((occupiedBeds / totalBeds) * 100).toFixed(1)) : 0;

  return {
    totalProperties: list.length,
    activeListings,
    pausedListings,
    draftListings,
    totalBeds,
    occupiedBeds,
    occupancyRate,
    estimatedMonthlyRevenue,
    properties: propertyBreakdown,
  };
};
