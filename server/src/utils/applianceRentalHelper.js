export const VALID_APPLIANCE_TYPES = [
  'air_cooler',
  'mini_fridge',
  'study_desk',
  'ergonomic_chair',
  'mattress',
  'heater',
];

export const VALID_RENTAL_STATUSES = ['active', 'returned', 'damaged'];

export const DEFAULT_APPLIANCE_RATES = {
  air_cooler: { monthlyFee: 600, deposit: 1000 },
  mini_fridge: { monthlyFee: 800, deposit: 1500 },
  study_desk: { monthlyFee: 300, deposit: 500 },
  ergonomic_chair: { monthlyFee: 250, deposit: 500 },
  mattress: { monthlyFee: 200, deposit: 400 },
  heater: { monthlyFee: 350, deposit: 600 },
};

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function normalizeSerial(value) {
  return String(value ?? '').trim().toUpperCase().replace(/\s+/g, '');
}

function getActiveRentals(rentals) {
  return (Array.isArray(rentals) ? rentals : []).filter(
    (item) =>
      isPlainObject(item) &&
      String(item.status ?? 'active').trim().toLowerCase() === 'active'
  );
}

function roundCurrency(value) {
  return Number(Math.max(0, Number(value) || 0).toFixed(2));
}

/**
 * Validate a resident appliance/furniture add-on rental against format, duplicates, and stock limits.
 */
export function validateApplianceRental(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    tenantId,
    roomNumber,
    applianceType,
    serialNumber = '',
    existingRentals = [],
    availableStockByType = {},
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

  const cleanType = String(applianceType ?? '').trim().toLowerCase();
  const isKnownType = VALID_APPLIANCE_TYPES.includes(cleanType);
  if (!isKnownType) {
    errors.push('Invalid appliance type');
  }

  const cleanSerial = normalizeSerial(serialNumber);
  if (cleanSerial && !/^[A-Z0-9-]{3,20}$/.test(cleanSerial)) {
    errors.push('Invalid appliance serial number format');
  }

  const activeRentals = getActiveRentals(existingRentals);

  if (
    cleanTenantId &&
    isKnownType &&
    activeRentals.some(
      (item) =>
        String(item.tenantId ?? '').trim() === cleanTenantId &&
        String(item.applianceType ?? '').trim().toLowerCase() === cleanType
    )
  ) {
    errors.push(`Tenant already has an active rental for ${cleanType}`);
  }

  if (
    cleanSerial &&
    activeRentals.some((item) => normalizeSerial(item.serialNumber) === cleanSerial)
  ) {
    errors.push('Appliance serial number is already assigned');
  }

  if (isKnownType) {
    const stockMap = isPlainObject(availableStockByType) ? availableStockByType : {};
    if (stockMap[cleanType] !== undefined) {
      const totalStock = Math.max(0, Math.floor(Number(stockMap[cleanType]) || 0));
      const rentedCount = activeRentals.filter(
        (item) => String(item.applianceType ?? '').trim().toLowerCase() === cleanType
      ).length;

      if (rentedCount >= totalStock) {
        errors.push(`No stock available for ${cleanType}`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    rental:
      errors.length === 0
        ? {
            tenantId: cleanTenantId,
            roomNumber: cleanRoom,
            applianceType: cleanType,
            serialNumber: cleanSerial,
            status: 'active',
          }
        : null,
  };
}

/**
 * Summarize active appliance rentals, monthly fees, and held security deposits.
 */
export function calculateApplianceRentalSummary(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const { rentals = [], rateOverrides = {} } = safeOptions;

  const overrides = isPlainObject(rateOverrides) ? rateOverrides : {};
  const activeRentals = getActiveRentals(rentals).filter((item) =>
    VALID_APPLIANCE_TYPES.includes(
      String(item.applianceType ?? '').trim().toLowerCase()
    )
  );

  const itemizedRentals = activeRentals.map((item) => {
    const type = String(item.applianceType).trim().toLowerCase();
    const base = DEFAULT_APPLIANCE_RATES[type];
    const custom = isPlainObject(overrides[type]) ? overrides[type] : {};

    const monthlyFee = roundCurrency(
      item.monthlyFee ?? custom.monthlyFee ?? base.monthlyFee
    );
    const deposit = roundCurrency(item.deposit ?? custom.deposit ?? base.deposit);

    return {
      tenantId: String(item.tenantId ?? '').trim(),
      roomNumber: String(item.roomNumber ?? '').trim(),
      applianceType: type,
      serialNumber: normalizeSerial(item.serialNumber),
      monthlyFee,
      deposit,
    };
  });

  const totalMonthlyFee = roundCurrency(
    itemizedRentals.reduce((sum, entry) => sum + entry.monthlyFee, 0)
  );
  const totalDepositHeld = roundCurrency(
    itemizedRentals.reduce((sum, entry) => sum + entry.deposit, 0)
  );

  return {
    activeCount: itemizedRentals.length,
    totalMonthlyFee,
    totalDepositHeld,
    itemizedRentals,
  };
}
