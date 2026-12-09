export const VALID_DEVICE_TYPES = ['laptop', 'smartphone', 'tablet', 'other'];

export const VALID_ACCESS_STATUSES = ['active', 'suspended', 'revoked'];

export const VALID_TOPUP_PACKS = {
  boost_25gb: { dataGb: 25, price: 150 },
  boost_50gb: { dataGb: 50, price: 250 },
  boost_100gb: { dataGb: 100, price: 450 },
};

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function roundTwo(value) {
  return Number(value.toFixed(2));
}

/**
 * Normalize a MAC address into canonical colon-separated uppercase hex format, or null if invalid.
 */
export function normalizeMacAddress(macInput) {
  const rawHex = String(macInput ?? '')
    .replace(/[:\-\s]/g, '')
    .toUpperCase();
  if (!/^[0-9A-F]{12}$/.test(rawHex)) {
    return null;
  }
  return rawHex.match(/.{2}/g).join(':');
}

/**
 * Validate a tenant's Wi-Fi device registration against MAC uniqueness and per-tenant device limits.
 */
export function validateWifiDeviceRegistration(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    tenantId,
    roomNumber,
    macAddress,
    deviceType = 'smartphone',
    existingDevices = [],
    maxDevicesPerTenant = 2,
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

  const cleanType = String(deviceType ?? 'smartphone').trim().toLowerCase();
  if (!VALID_DEVICE_TYPES.includes(cleanType)) {
    errors.push('Invalid device type');
  }

  const formattedMac = normalizeMacAddress(macAddress);
  if (!formattedMac) {
    errors.push('Valid MAC address is required');
  }

  const activeDevices = (
    Array.isArray(existingDevices) ? existingDevices : []
  ).filter(
    (item) =>
      isPlainObject(item) &&
      String(item.status ?? 'active').trim().toLowerCase() === 'active'
  );

  if (
    formattedMac &&
    activeDevices.some(
      (item) => normalizeMacAddress(item.macAddress) === formattedMac
    )
  ) {
    errors.push('MAC address is already registered');
  }

  const deviceCap = Math.max(1, Math.floor(Number(maxDevicesPerTenant) || 2));
  if (cleanTenantId) {
    const tenantDeviceCount = activeDevices.filter(
      (item) => String(item.tenantId ?? '').trim() === cleanTenantId
    ).length;

    if (tenantDeviceCount >= deviceCap) {
      errors.push('Maximum allowed Wi-Fi devices reached');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    device:
      errors.length === 0
        ? {
            tenantId: cleanTenantId,
            roomNumber: cleanRoom,
            macAddress: formattedMac,
            deviceType: cleanType,
            status: 'active',
          }
        : null,
  };
}

/**
 * Calculate allocated data quota, top-up packs cost, remaining allowance, overage, and throttling status.
 */
export function calculateWifiUsageSummary(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const { baseQuotaGb = 100, topupPacks = [], usedGb = 0 } = safeOptions;

  const baseGb = Math.max(0, Number(baseQuotaGb) || 0);
  let topupDataGb = 0;
  let topupCost = 0;
  let validPackCount = 0;

  for (const item of Array.isArray(topupPacks) ? topupPacks : []) {
    let packKey = '';
    if (typeof item === 'string') {
      packKey = item.trim().toLowerCase();
    } else if (isPlainObject(item)) {
      if (String(item.status ?? 'active').trim().toLowerCase() !== 'active') {
        continue;
      }
      packKey = String(item.packId ?? item.id ?? '').trim().toLowerCase();
    } else {
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(VALID_TOPUP_PACKS, packKey)) {
      topupDataGb += VALID_TOPUP_PACKS[packKey].dataGb;
      topupCost += VALID_TOPUP_PACKS[packKey].price;
      validPackCount += 1;
    }
  }

  const totalAllocatedGb = roundTwo(baseGb + topupDataGb);
  const consumedGb = roundTwo(Math.max(0, Number(usedGb) || 0));
  const remainingGb = roundTwo(Math.max(0, totalAllocatedGb - consumedGb));
  const overageGb = roundTwo(Math.max(0, consumedGb - totalAllocatedGb));

  let usagePercent = 0;
  if (totalAllocatedGb > 0) {
    usagePercent = Number(
      Math.min(100, (consumedGb / totalAllocatedGb) * 100).toFixed(1)
    );
  } else if (consumedGb > 0) {
    usagePercent = 100;
  }

  const isThrottled = totalAllocatedGb === 0 || consumedGb >= totalAllocatedGb;

  return {
    baseQuotaGb: roundTwo(baseGb),
    topupDataGb: roundTwo(topupDataGb),
    topupCost: roundTwo(topupCost),
    validPackCount,
    totalAllocatedGb,
    usedGb: consumedGb,
    remainingGb,
    overageGb,
    usagePercent,
    isThrottled,
  };
}
