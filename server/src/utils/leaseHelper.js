const MS_PER_DAY = 86400000;

const toNonNegativeFinite = (value) => {
  if (
    value === null ||
    value === undefined ||
    typeof value === 'boolean' ||
    typeof value === 'object' ||
    (typeof value === 'string' && value.trim() === '')
  ) {
    return 0;
  }
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : 0;
};

const parseUtcMidnight = (value) => {
  if (value === undefined || value === null || value === '' || typeof value === 'boolean') {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
};

/**
 * Calculates daily rate and prorated rent for a partial-month stay.
 */
export const calculateProratedRent = ({
  monthlyRent = 0,
  daysStayed = 0,
  daysInMonth = 30,
} = {}) => {
  const rent = toNonNegativeFinite(monthlyRent);
  const rawMonthDays = Number(daysInMonth);
  const totalDays =
    Number.isInteger(rawMonthDays) && rawMonthDays >= 28 && rawMonthDays <= 31
      ? rawMonthDays
      : 30;

  const stayed = Math.floor(toNonNegativeFinite(daysStayed));
  const daysCharged = Math.min(totalDays, Math.max(0, stayed));

  const dailyRate = Number((rent / totalDays).toFixed(2));
  const proratedAmount = Number(((rent / totalDays) * daysCharged).toFixed(2));

  return {
    dailyRate,
    proratedAmount,
    daysCharged,
  };
};

/**
 * Evaluates whether lock-in and notice-period requirements are satisfied for a move-out.
 */
export const evaluateNoticePeriod = ({
  moveInDate,
  noticeDate,
  moveOutDate,
  lockInMonths = 0,
  noticePeriodDays = 30,
} = {}) => {
  const moveInUtc = parseUtcMidnight(moveInDate);
  const noticeUtc = parseUtcMidnight(noticeDate);
  const moveOutUtc = parseUtcMidnight(moveOutDate);

  if (moveInUtc === null || noticeUtc === null || moveOutUtc === null) {
    return {
      valid: false,
      error: 'Valid move-in, notice, and move-out dates are required',
    };
  }

  const stayDays = Math.floor((moveOutUtc - moveInUtc) / MS_PER_DAY);
  const noticeGivenDays = Math.floor((moveOutUtc - noticeUtc) / MS_PER_DAY);

  const requiredLockInDays = Math.floor(toNonNegativeFinite(lockInMonths)) * 30;
  const requiredNoticeDays = Math.floor(toNonNegativeFinite(noticePeriodDays));

  const isLockInCleared = stayDays >= requiredLockInDays;
  const isNoticeSufficient = noticeGivenDays >= requiredNoticeDays;
  const shortfallNoticeDays = Math.max(
    0,
    requiredNoticeDays - Math.max(0, noticeGivenDays)
  );

  return {
    valid: true,
    stayDays,
    noticeGivenDays,
    isLockInCleared,
    isNoticeSufficient,
    shortfallNoticeDays,
  };
};

/**
 * Calculates itemized deductions, refundable security deposit, and any tenant balance due.
 */
export const calculateDepositRefund = ({
  securityDeposit = 0,
  pendingRent = 0,
  maintenanceDeduction = 0,
  noticePenalty = 0,
} = {}) => {
  const deposit = toNonNegativeFinite(securityDeposit);
  const pending = toNonNegativeFinite(pendingRent);
  const maintenance = toNonNegativeFinite(maintenanceDeduction);
  const penalty = toNonNegativeFinite(noticePenalty);

  const totalDeductions = Number((pending + maintenance + penalty).toFixed(2));
  const refundableAmount = Number(Math.max(0, deposit - totalDeductions).toFixed(2));
  const balanceDueFromTenant = Number(Math.max(0, totalDeductions - deposit).toFixed(2));

  return {
    securityDeposit: Number(deposit.toFixed(2)),
    totalDeductions,
    refundableAmount,
    balanceDueFromTenant,
  };
};
