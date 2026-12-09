export const VALID_SETTLEMENT_STATUSES = [
  'full_refund',
  'partial_refund',
  'settled_zero',
  'balance_due',
];

const MS_PER_DAY = 86400000;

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

function toUtcMidnightMs(date) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function normalizeNonNegative(value) {
  return Math.max(0, Number(value) || 0);
}

function roundTwo(value) {
  return Number(value.toFixed(2));
}

/**
 * Evaluate move-out notice compliance and lock-in period status in UTC days.
 */
export function evaluateMoveOutNotice(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    moveInDate,
    noticeDate,
    intendedMoveOutDate,
    minNoticeDays = 30,
    lockInMonths = 3,
  } = safeOptions;

  const inDate = parseValidDate(moveInDate);
  if (!inDate) {
    return { valid: false, error: 'Valid move-in date is required' };
  }

  const notDate = parseValidDate(noticeDate);
  if (!notDate) {
    return { valid: false, error: 'Valid notice date is required' };
  }

  const outDate = parseValidDate(intendedMoveOutDate);
  if (!outDate) {
    return { valid: false, error: 'Valid intended move-out date is required' };
  }

  const inUtc = toUtcMidnightMs(inDate);
  const notUtc = toUtcMidnightMs(notDate);
  const outUtc = toUtcMidnightMs(outDate);

  if (outUtc < inUtc) {
    return {
      valid: false,
      error: 'Intended move-out date cannot be before move-in date',
    };
  }

  if (outUtc < notUtc) {
    return {
      valid: false,
      error: 'Intended move-out date cannot be before notice date',
    };
  }

  const stayDurationDays = Math.floor((outUtc - inUtc) / MS_PER_DAY);
  const noticeDaysGiven = Math.floor((outUtc - notUtc) / MS_PER_DAY);

  const requiredNotice = Math.max(0, Math.floor(Number(minNoticeDays) || 0));
  const lockMonths = Math.max(0, Math.floor(Number(lockInMonths) || 0));

  const lockInEndUtc = Date.UTC(
    inDate.getUTCFullYear(),
    inDate.getUTCMonth() + lockMonths,
    inDate.getUTCDate()
  );

  const isLockInViolated = lockMonths > 0 && outUtc < lockInEndUtc;
  const shortfallNoticeDays = Math.max(0, requiredNotice - noticeDaysGiven);
  const isNoticeCompliant = shortfallNoticeDays === 0;

  return {
    valid: true,
    stayDurationDays,
    noticeDaysGiven,
    shortfallNoticeDays,
    isNoticeCompliant,
    isLockInViolated,
    lockInEndDate: new Date(lockInEndUtc).toISOString().slice(0, 10),
  };
}

/**
 * Calculate final move-out security deposit refund or balance due after itemized deductions.
 */
export function calculateDepositSettlement(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    securityDeposit = 0,
    unpaidRent = 0,
    utilityDues = 0,
    damageDeductions = 0,
    noticeShortfallPenalty = 0,
    cleaningFee = 0,
  } = safeOptions;

  const deposit = normalizeNonNegative(securityDeposit);
  const rent = normalizeNonNegative(unpaidRent);
  const utilities = normalizeNonNegative(utilityDues);
  const damages = normalizeNonNegative(damageDeductions);
  const penalty = normalizeNonNegative(noticeShortfallPenalty);
  const cleaning = normalizeNonNegative(cleaningFee);

  const totalDeductions = roundTwo(rent + utilities + damages + penalty + cleaning);
  const refundableAmount = roundTwo(Math.max(0, deposit - totalDeductions));
  const additionalBalanceOwed = roundTwo(Math.max(0, totalDeductions - deposit));

  let settlementStatus = 'settled_zero';
  if (totalDeductions === 0 && deposit > 0) {
    settlementStatus = 'full_refund';
  } else if (refundableAmount > 0 && totalDeductions > 0) {
    settlementStatus = 'partial_refund';
  } else if (additionalBalanceOwed > 0) {
    settlementStatus = 'balance_due';
  }

  return {
    securityDeposit: roundTwo(deposit),
    deductions: {
      unpaidRent: roundTwo(rent),
      utilityDues: roundTwo(utilities),
      damageDeductions: roundTwo(damages),
      noticeShortfallPenalty: roundTwo(penalty),
      cleaningFee: roundTwo(cleaning),
    },
    totalDeductions,
    refundableAmount,
    additionalBalanceOwed,
    settlementStatus,
  };
}
