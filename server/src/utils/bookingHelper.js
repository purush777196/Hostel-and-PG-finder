export const VALID_BOOKING_TYPES = ['visit', 'bed_booking'];

export const VALID_BOOKING_STATUSES = [
  'pending',
  'confirmed',
  'rejected',
  'cancelled',
  'completed',
];

export const VALID_VISIT_SLOTS = ['morning', 'afternoon', 'evening'];

export const ALLOWED_STATUS_TRANSITIONS = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  rejected: [],
  cancelled: [],
  completed: [],
};

const normalizeToken = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '');

/**
 * Checks whether a booking status can transition from currentStatus to nextStatus.
 */
export const canTransitionBookingStatus = (currentStatus, nextStatus) => {
  const current = normalizeToken(currentStatus);
  const next = normalizeToken(nextStatus);

  if (!Object.hasOwn(ALLOWED_STATUS_TRANSITIONS, current)) {
    return false;
  }

  return ALLOWED_STATUS_TRANSITIONS[current].includes(next);
};

/**
 * Validates a scheduled visit date (not in the past in UTC) and time slot.
 */
export const validateVisitSlot = ({ preferredDate, timeSlot } = {}, now = new Date()) => {
  const errors = [];

  if (preferredDate === undefined || preferredDate === null || preferredDate === '') {
    errors.push('A valid preferred visit date is required');
  } else {
    const parsedDate = new Date(preferredDate);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.push('A valid preferred visit date is required');
    } else {
      const refNow = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
      const todayStartUtc = Date.UTC(
        refNow.getUTCFullYear(),
        refNow.getUTCMonth(),
        refNow.getUTCDate()
      );
      if (parsedDate.getTime() < todayStartUtc) {
        errors.push('Preferred visit date cannot be in the past');
      }
    }
  }

  const normalizedSlot = normalizeToken(timeSlot);
  if (!VALID_VISIT_SLOTS.includes(normalizedSlot)) {
    errors.push('Time slot must be morning, afternoon, or evening');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

/**
 * Normalizes booking metadata and derives whether the booking is currently active.
 */
export const buildBookingSummary = (booking = {}) => {
  const source = booking && typeof booking === 'object' ? booking : {};

  const rawType = normalizeToken(source.type);
  const type = VALID_BOOKING_TYPES.includes(rawType) ? rawType : 'visit';

  const rawStatus = normalizeToken(source.status);
  const status = VALID_BOOKING_STATUSES.includes(rawStatus) ? rawStatus : 'pending';

  const tenantName =
    typeof source.tenantName === 'string' && source.tenantName.trim()
      ? source.tenantName.trim()
      : 'Guest';

  const roomType =
    typeof source.roomType === 'string' && source.roomType.trim()
      ? source.roomType.trim()
      : 'Standard';

  const isActive = status === 'pending' || status === 'confirmed';

  return {
    type,
    status,
    tenantName,
    roomType,
    isActive,
  };
};
