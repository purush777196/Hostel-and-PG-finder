export const VALID_PARCEL_CARRIERS = [
  'amazon',
  'flipkart',
  'swiggy',
  'zomato',
  'blinkit',
  'bluedart',
  'delhivery',
  'india_post',
  'other',
];

export const VALID_PARCEL_STATUSES = [
  'received',
  'notified',
  'picked_up',
  'returned',
];

const MS_PER_HOUR = 3600000;

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function parseValidDate(value) {
  if (
    !value ||
    typeof value === 'boolean' ||
    (typeof value === 'object' && !(value instanceof Date))
  ) {
    return null;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Validate and normalize a gate parcel/courier log entry.
 */
export function validateParcelEntry(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    recipientId,
    roomNumber,
    carrier = 'other',
    trackingId = '',
    requiresColdStorage = false,
    receivedAt = new Date(),
  } = safeOptions;

  const errors = [];

  const cleanRecipientId = String(recipientId ?? '').trim();
  if (!cleanRecipientId) {
    errors.push('Recipient ID is required');
  }

  const cleanRoomNumber = String(roomNumber ?? '').trim();
  if (!cleanRoomNumber) {
    errors.push('Room number is required');
  }

  const cleanCarrier = String(carrier ?? 'other').trim().toLowerCase();
  if (!VALID_PARCEL_CARRIERS.includes(cleanCarrier)) {
    errors.push('Invalid parcel carrier');
  }

  const cleanTrackingId = String(trackingId ?? '').trim();
  if (cleanTrackingId.length > 40) {
    errors.push('Tracking ID cannot exceed 40 characters');
  }

  const parsedReceived = parseValidDate(receivedAt);
  if (!parsedReceived) {
    errors.push('Valid received timestamp is required');
  }

  const coldStorage = Boolean(requiresColdStorage);

  return {
    valid: errors.length === 0,
    errors,
    entry:
      errors.length === 0
        ? {
            recipientId: cleanRecipientId,
            roomNumber: cleanRoomNumber,
            carrier: cleanCarrier,
            trackingId: cleanTrackingId,
            requiresColdStorage: coldStorage,
            status: 'received',
            receivedAt: parsedReceived.toISOString(),
          }
        : null,
  };
}

/**
 * Evaluate pending parcels and identify unclaimed standard or cold-storage items past retention limits.
 */
export function evaluateUnclaimedParcels(
  parcels = [],
  options = {},
  now = new Date()
) {
  const safeOptions = isPlainObject(options) ? options : {};
  const { maxRetentionHours = 72, perishableRetentionHours = 6 } = safeOptions;

  const refNow = parseValidDate(now);
  if (!refNow) {
    return { valid: false, error: 'Valid reference timestamp is required' };
  }

  const standardLimit = Math.max(1, Math.floor(Number(maxRetentionHours) || 72));
  const perishableLimit = Math.max(
    1,
    Math.floor(Number(perishableRetentionHours) || 6)
  );

  const pendingParcels = (Array.isArray(parcels) ? parcels : [])
    .filter((item) => {
      if (!isPlainObject(item)) {
        return false;
      }
      const status = String(item.status ?? 'received').trim().toLowerCase();
      if (status !== 'received' && status !== 'notified') {
        return false;
      }
      return parseValidDate(item.receivedAt) !== null;
    });

  const overdueParcels = [];
  for (const item of pendingParcels) {
    const receivedDate = parseValidDate(item.receivedAt);
    const coldStorage = Boolean(item.requiresColdStorage);
    const limitHours = coldStorage ? perishableLimit : standardLimit;
    const hoursHeld = Number(
      Math.max(0, (refNow.getTime() - receivedDate.getTime()) / MS_PER_HOUR).toFixed(1)
    );

    if (hoursHeld > limitHours) {
      overdueParcels.push({
        id: String(item._id ?? item.id ?? '').trim(),
        recipientId: String(item.recipientId ?? '').trim(),
        roomNumber: String(item.roomNumber ?? '').trim(),
        requiresColdStorage: coldStorage,
        hoursHeld,
        limitHours,
      });
    }
  }

  return {
    valid: true,
    pendingCount: pendingParcels.length,
    overdueCount: overdueParcels.length,
    overdueParcels,
  };
}

/**
 * Verify whether a claimant can mark a parcel as picked up.
 */
export function canMarkParcelPickedUp(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const { status, recipientId, claimedById } = safeOptions;

  const cleanStatus = String(status ?? '').trim().toLowerCase();
  if (cleanStatus !== 'received' && cleanStatus !== 'notified') {
    return { allowed: false, reason: 'Parcel is not available for pickup' };
  }

  const ownerId = String(recipientId ?? '').trim();
  const claimantId = String(claimedById ?? '').trim();
  if (!ownerId || !claimantId || ownerId !== claimantId) {
    return { allowed: false, reason: 'Claimant does not match parcel recipient' };
  }

  return { allowed: true, nextStatus: 'picked_up' };
}
