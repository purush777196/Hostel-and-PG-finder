export const VALID_CLEANING_TYPES = [
  'regular',
  'deep_clean',
  'washroom_only',
  'pest_control',
];

export const VALID_CLEANING_SLOTS = ['morning', 'afternoon', 'evening'];

export const VALID_CLEANING_STATUSES = [
  'scheduled',
  'in_progress',
  'completed',
  'cancelled',
  'skipped',
];

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function toUtcDayKey(dateInput) {
  if (
    !dateInput ||
    typeof dateInput === 'boolean' ||
    (typeof dateInput === 'object' && !(dateInput instanceof Date))
  ) {
    return null;
  }
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  const year = parsed.getUTCFullYear();
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Validate a room cleaning request against active same-day duplicates and per-slot capacity.
 */
export function validateCleaningRequest(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    roomId,
    tenantId,
    scheduledDate,
    slot = 'morning',
    cleaningType = 'regular',
    existingRequests = [],
    maxRoomsPerSlot = 6,
  } = safeOptions;

  const cleanRoomId = String(roomId ?? '').trim();
  if (!cleanRoomId) {
    return { valid: false, error: 'Room ID is required' };
  }

  const cleanTenantId = String(tenantId ?? '').trim();
  if (!cleanTenantId) {
    return { valid: false, error: 'Tenant ID is required' };
  }

  const targetDayKey = toUtcDayKey(scheduledDate);
  if (!targetDayKey) {
    return { valid: false, error: 'Valid scheduled date is required' };
  }

  const cleanSlot = String(slot ?? 'morning').trim().toLowerCase();
  if (!VALID_CLEANING_SLOTS.includes(cleanSlot)) {
    return { valid: false, error: 'Invalid cleaning slot' };
  }

  const cleanType = String(cleaningType ?? 'regular').trim().toLowerCase();
  if (!VALID_CLEANING_TYPES.includes(cleanType)) {
    return { valid: false, error: 'Invalid cleaning type' };
  }

  const activeDayRequests = (
    Array.isArray(existingRequests) ? existingRequests : []
  ).filter((item) => {
    if (!isPlainObject(item)) {
      return false;
    }
    const status = String(item.status ?? 'scheduled').trim().toLowerCase();
    if (status !== 'scheduled' && status !== 'in_progress') {
      return false;
    }
    return toUtcDayKey(item.scheduledDate) === targetDayKey;
  });

  const hasDuplicateRoomRequest = activeDayRequests.some(
    (item) => String(item.roomId ?? '').trim() === cleanRoomId
  );
  if (hasDuplicateRoomRequest) {
    return {
      valid: false,
      error: 'An active cleaning request already exists for this room on the selected date',
    };
  }

  const maxCap = Math.max(1, Math.floor(Number(maxRoomsPerSlot) || 6));
  const slotCount = activeDayRequests.filter(
    (item) => String(item.slot ?? '').trim().toLowerCase() === cleanSlot
  ).length;
  if (slotCount >= maxCap) {
    return {
      valid: false,
      error: 'Selected cleaning slot has reached maximum room capacity',
    };
  }

  return {
    valid: true,
    request: {
      roomId: cleanRoomId,
      tenantId: cleanTenantId,
      scheduledDate: targetDayKey,
      slot: cleanSlot,
      cleaningType: cleanType,
      status: 'scheduled',
    },
  };
}

/**
 * Summarize daily housekeeping progress and room completion rate for a target UTC date.
 */
export function summarizeHousekeepingProgress(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const { totalRooms = 0, requests = [], targetDate } = safeOptions;

  const targetDayKey = toUtcDayKey(targetDate);
  if (!targetDayKey) {
    return { valid: false, error: 'Valid target date is required' };
  }

  const roomsTotal = Math.max(0, Math.floor(Number(totalRooms) || 0));
  const byStatus = Object.fromEntries(
    VALID_CLEANING_STATUSES.map((status) => [status, 0])
  );

  const matchingRequests = (Array.isArray(requests) ? requests : []).filter(
    (item) => isPlainObject(item) && toUtcDayKey(item.scheduledDate) === targetDayKey
  );

  const completedRoomIds = new Set();
  for (const item of matchingRequests) {
    const st = String(item.status ?? 'scheduled').trim().toLowerCase();
    if (VALID_CLEANING_STATUSES.includes(st)) {
      byStatus[st] += 1;
    }
    if (st === 'completed') {
      const cleanRoom = String(item.roomId ?? '').trim();
      if (cleanRoom) {
        completedRoomIds.add(cleanRoom);
      }
    }
  }

  const completedRoomsCount =
    roomsTotal > 0
      ? Math.min(roomsTotal, completedRoomIds.size)
      : completedRoomIds.size;
  const completionRatePercent =
    roomsTotal > 0
      ? Number(((completedRoomsCount / roomsTotal) * 100).toFixed(1))
      : 0;

  return {
    valid: true,
    date: targetDayKey,
    totalRooms: roomsTotal,
    totalRequests: matchingRequests.length,
    completedRoomsCount,
    completionRatePercent,
    byStatus,
  };
}
