export const VALID_LAUNDRY_SLOTS = ['morning', 'afternoon', 'evening', 'night'];

const MS_PER_DAY = 86400000;

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function parseValidDate(dateInput) {
  if (
    !dateInput ||
    typeof dateInput === 'boolean' ||
    (typeof dateInput === 'object' && !(dateInput instanceof Date))
  ) {
    return null;
  }
  const parsed = new Date(dateInput);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toUtcMidnightMs(date) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/**
 * Parse a date input and format it as a UTC YYYY-MM-DD string, or null if invalid.
 */
export function toUtcDayKey(dateInput) {
  const parsed = parseValidDate(dateInput);
  if (!parsed) {
    return null;
  }
  const year = parsed.getUTCFullYear();
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getActiveBookings(existingBookings) {
  return (Array.isArray(existingBookings) ? existingBookings : []).filter(
    (item) =>
      isPlainObject(item) &&
      String(item.status ?? 'booked').trim().toLowerCase() !== 'cancelled'
  );
}

/**
 * Validate a laundry machine slot booking against machine conflicts and Monday-Sunday weekly quotas.
 */
export function validateLaundryBooking(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    tenantId,
    machineId,
    bookingDate,
    slot,
    existingBookings = [],
    weeklyLimit = 2,
  } = safeOptions;

  const cleanTenantId = String(tenantId ?? '').trim();
  if (!cleanTenantId) {
    return { valid: false, error: 'Tenant ID is required' };
  }

  const cleanMachineId = String(machineId ?? '').trim();
  if (!cleanMachineId) {
    return { valid: false, error: 'Machine ID is required' };
  }

  const parsedDate = parseValidDate(bookingDate);
  const targetDayKey = parsedDate ? toUtcDayKey(parsedDate) : null;
  if (!targetDayKey) {
    return { valid: false, error: 'Valid booking date is required' };
  }

  const cleanSlot = String(slot ?? '').trim().toLowerCase();
  if (!VALID_LAUNDRY_SLOTS.includes(cleanSlot)) {
    return { valid: false, error: 'Invalid laundry slot' };
  }

  const activeBookings = getActiveBookings(existingBookings);

  const hasMachineConflict = activeBookings.some((item) => {
    const itemMachine = String(item.machineId ?? '').trim();
    const itemSlot = String(item.slot ?? '').trim().toLowerCase();
    const itemDayKey = toUtcDayKey(item.bookingDate);
    return (
      itemMachine === cleanMachineId &&
      itemSlot === cleanSlot &&
      itemDayKey === targetDayKey
    );
  });

  if (hasMachineConflict) {
    return {
      valid: false,
      error: 'Selected machine is already booked for this slot',
    };
  }

  const targetUtc = toUtcMidnightMs(parsedDate);
  const dayOfWeek = parsedDate.getUTCDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const mondayUtc = targetUtc + diffToMonday * MS_PER_DAY;
  const sundayUtc = mondayUtc + 6 * MS_PER_DAY;

  const tenantWeeklyCount = activeBookings.filter((item) => {
    if (String(item.tenantId ?? '').trim() !== cleanTenantId) {
      return false;
    }
    const itemDate = parseValidDate(item.bookingDate);
    if (!itemDate) {
      return false;
    }
    const itemUtc = toUtcMidnightMs(itemDate);
    return itemUtc >= mondayUtc && itemUtc <= sundayUtc;
  }).length;

  const maxWeekly = Math.max(1, Math.floor(Number(weeklyLimit) || 2));
  if (tenantWeeklyCount >= maxWeekly) {
    return { valid: false, error: 'Weekly laundry slot limit reached' };
  }

  return {
    valid: true,
    booking: {
      tenantId: cleanTenantId,
      machineId: cleanMachineId,
      date: targetDayKey,
      slot: cleanSlot,
      status: 'booked',
    },
  };
}

/**
 * Summarize available and booked laundry machines per slot on a given UTC date.
 */
export function summarizeMachineAvailability(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const { machineIds = [], existingBookings = [], targetDate } = safeOptions;

  const targetDayKey = toUtcDayKey(targetDate);
  if (!targetDayKey) {
    return { valid: false, error: 'Valid target date is required' };
  }

  const seenMachines = new Set();
  const machines = [];
  for (const id of Array.isArray(machineIds) ? machineIds : []) {
    const cleanId = String(id ?? '').trim();
    if (cleanId && !seenMachines.has(cleanId)) {
      seenMachines.add(cleanId);
      machines.push(cleanId);
    }
  }

  const dayBookings = getActiveBookings(existingBookings).filter(
    (item) => toUtcDayKey(item.bookingDate) === targetDayKey
  );

  const slots = {};
  for (const slot of VALID_LAUNDRY_SLOTS) {
    const bookedSet = new Set();
    for (const item of dayBookings) {
      if (String(item.slot ?? '').trim().toLowerCase() === slot) {
        const bookedMachine = String(item.machineId ?? '').trim();
        if (bookedMachine) {
          bookedSet.add(bookedMachine);
        }
      }
    }

    const availableMachineIds = machines.filter((id) => !bookedSet.has(id));
    slots[slot] = {
      totalMachines: machines.length,
      bookedCount: machines.length - availableMachineIds.length,
      availableMachineIds,
    };
  }

  return {
    valid: true,
    date: targetDayKey,
    slots,
  };
}
