export const VALID_VEHICLE_TYPES = ['bicycle', 'two_wheeler', 'car'];

export const VALID_PERMIT_STATUSES = ['active', 'expired', 'revoked'];

export const DEFAULT_PARKING_CAPACITY = {
  bicycle: 15,
  two_wheeler: 20,
  car: 2,
};

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function normalizeRegistration(value) {
  return String(value ?? '').trim().toUpperCase().replace(/\s+/g, '');
}

function getActivePermits(permits) {
  return (Array.isArray(permits) ? permits : []).filter(
    (item) =>
      isPlainObject(item) &&
      String(item.status ?? 'active').trim().toLowerCase() === 'active'
  );
}

function resolveCapacityForType(customCaps, type) {
  const rawCap =
    customCaps[type] !== undefined
      ? customCaps[type]
      : DEFAULT_PARKING_CAPACITY[type];
  return Math.max(0, Math.floor(Number(rawCap) || 0));
}

/**
 * Validate a resident parking permit request against format, duplicate, and slot capacity rules.
 */
export function validateParkingPermitRequest(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    tenantId,
    roomNumber,
    vehicleType = 'two_wheeler',
    registrationNumber = '',
    existingPermits = [],
    capacityByType = DEFAULT_PARKING_CAPACITY,
  } = safeOptions;

  const errors = [];

  const cleanTenantId = String(tenantId ?? '').trim();
  if (!cleanTenantId) {
    errors.push('Tenant ID is required');
  }

  const cleanRoom = String(roomNumber ?? '').trim();
  if (!cleanRoom) {
    errors.push('Room number is required');
  }

  const cleanType = String(vehicleType ?? 'two_wheeler').trim().toLowerCase();
  const isKnownType = VALID_VEHICLE_TYPES.includes(cleanType);
  if (!isKnownType) {
    errors.push('Invalid vehicle type');
  }

  const cleanReg = normalizeRegistration(registrationNumber);
  if (isKnownType && cleanType !== 'bicycle' && !cleanReg) {
    errors.push('Registration number is required for motorized vehicles');
  }
  if (cleanReg && !/^[A-Z0-9-]{4,15}$/.test(cleanReg)) {
    errors.push('Invalid vehicle registration format');
  }

  const activePermits = getActivePermits(existingPermits);

  if (
    cleanTenantId &&
    activePermits.some((item) => String(item.tenantId ?? '').trim() === cleanTenantId)
  ) {
    errors.push('Tenant already has an active parking permit');
  }

  if (
    cleanReg &&
    activePermits.some(
      (item) => normalizeRegistration(item.registrationNumber) === cleanReg
    )
  ) {
    errors.push('Vehicle registration number is already registered');
  }

  if (isKnownType) {
    const customCaps = isPlainObject(capacityByType) ? capacityByType : {};
    const typeCap = resolveCapacityForType(customCaps, cleanType);
    const activeForType = activePermits.filter(
      (item) => String(item.vehicleType ?? '').trim().toLowerCase() === cleanType
    ).length;

    if (activeForType >= typeCap) {
      errors.push(`No parking slots available for ${cleanType}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    permit:
      errors.length === 0
        ? {
            tenantId: cleanTenantId,
            roomNumber: cleanRoom,
            vehicleType: cleanType,
            registrationNumber: cleanReg,
            status: 'active',
          }
        : null,
  };
}

/**
 * Summarize active parking occupancy and remaining slot availability by vehicle type.
 */
export function summarizeParkingOccupancy(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const { permits = [], capacityByType = DEFAULT_PARKING_CAPACITY } = safeOptions;

  const customCaps = isPlainObject(capacityByType) ? capacityByType : {};
  const activePermits = getActivePermits(permits);

  const byType = {};
  for (const type of VALID_VEHICLE_TYPES) {
    const capacity = resolveCapacityForType(customCaps, type);
    const occupied = activePermits.filter(
      (item) => String(item.vehicleType ?? '').trim().toLowerCase() === type
    ).length;
    const available = Math.max(0, capacity - occupied);
    const occupancyPercent =
      capacity > 0 ? Number(((occupied / capacity) * 100).toFixed(1)) : 0;

    byType[type] = {
      capacity,
      occupied,
      available,
      occupancyPercent,
    };
  }

  const totalCapacity = VALID_VEHICLE_TYPES.reduce(
    (sum, type) => sum + byType[type].capacity,
    0
  );
  const totalOccupied = VALID_VEHICLE_TYPES.reduce(
    (sum, type) => sum + byType[type].occupied,
    0
  );
  const totalAvailable = Math.max(0, totalCapacity - totalOccupied);

  return {
    totalCapacity,
    totalOccupied,
    totalAvailable,
    byType,
  };
}
