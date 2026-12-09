export const VALID_VISITOR_RELATIONS = [
  'parent',
  'sibling',
  'friend',
  'guardian',
  'other',
];

export const VALID_PASS_STATUSES = [
  'pending',
  'approved',
  'checked_in',
  'checked_out',
  'rejected',
  'expired',
];

const MS_PER_MINUTE = 60000;

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function parseFiniteNumber(value) {
  if (
    value === undefined ||
    value === null ||
    typeof value === 'boolean' ||
    typeof value === 'object' ||
    (typeof value === 'string' && value.trim() === '')
  ) {
    return Number.NaN;
  }
  return Number(value);
}

/**
 * Validate and normalize a visitor pass request against PG duration and overnight rules.
 */
export function validateVisitorRequest(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    visitorName,
    relation,
    phone,
    visitDate,
    expectedDurationHours = 2,
    isOvernight = false,
    allowOvernightGuests = false,
  } = safeOptions;

  const errors = [];

  const cleanName = typeof visitorName === 'string' ? visitorName.trim() : '';
  if (cleanName.length < 2) {
    errors.push('Visitor name must be at least 2 characters');
  }

  const cleanRelation = String(relation ?? '').trim().toLowerCase();
  if (!VALID_VISITOR_RELATIONS.includes(cleanRelation)) {
    errors.push('Invalid visitor relation');
  }

  const cleanPhone = String(phone ?? '').replace(/[\s-]/g, '');
  if (!/^\d{10}$/.test(cleanPhone)) {
    errors.push('Valid 10-digit phone number is required');
  }

  const parsedDate = new Date(visitDate);
  if (!visitDate || typeof visitDate === 'boolean' || Number.isNaN(parsedDate.getTime())) {
    errors.push('Valid visit date is required');
  }

  const overnight = Boolean(isOvernight);
  const overnightAllowed = Boolean(allowOvernightGuests);

  const hours = parseFiniteNumber(expectedDurationHours);
  if (!Number.isFinite(hours) || hours < 1 || hours > 24) {
    errors.push('Expected duration must be between 1 and 24 hours');
  } else if (!overnight && hours > 12) {
    errors.push('Daytime visits cannot exceed 12 hours');
  }

  if (overnight && !overnightAllowed) {
    errors.push('Overnight guests are not permitted at this PG');
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized:
      errors.length === 0
        ? {
            visitorName: cleanName,
            relation: cleanRelation,
            phone: cleanPhone,
            visitDate: parsedDate.toISOString(),
            expectedDurationHours: hours,
            isOvernight: overnight,
          }
        : null,
  };
}

/**
 * Evaluate whether a visitor or resident check-out/current timestamp exceeds the gate curfew.
 */
export function evaluateGateCurfewStatus(options = {}, now = new Date()) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    checkInTime,
    checkOutTime = null,
    curfewHour = 22,
    graceMinutes = 15,
  } = safeOptions;

  const inDate = new Date(checkInTime);
  const refDate =
    checkOutTime !== null && checkOutTime !== undefined
      ? new Date(checkOutTime)
      : new Date(now);

  if (
    !checkInTime ||
    typeof checkInTime === 'boolean' ||
    Number.isNaN(inDate.getTime()) ||
    Number.isNaN(refDate.getTime())
  ) {
    return {
      valid: false,
      error: 'Valid check-in and reference timestamps are required',
    };
  }

  const parsedHour = parseFiniteNumber(curfewHour);
  const hour =
    Number.isInteger(parsedHour) && parsedHour >= 0 && parsedHour <= 23 ? parsedHour : 22;
  const grace = Math.max(0, Math.floor(Number(graceMinutes) || 0));

  const curfewDeadlineMs = Date.UTC(
    inDate.getUTCFullYear(),
    inDate.getUTCMonth(),
    inDate.getUTCDate(),
    hour,
    grace,
    0,
    0
  );

  const isLate = refDate.getTime() > curfewDeadlineMs;
  const minutesLate = isLate
    ? Math.ceil((refDate.getTime() - curfewDeadlineMs) / MS_PER_MINUTE)
    : 0;

  return {
    valid: true,
    isLate,
    minutesLate,
    curfewDeadline: new Date(curfewDeadlineMs).toISOString(),
  };
}
