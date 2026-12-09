function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Validate a tenant room transfer request against room availability and pending dues.
 */
export function validateRoomTransferRequest(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    tenantId,
    currentRoomId,
    targetRoomId,
    targetAvailableBeds = 0,
    pendingDues = 0,
    allowTransferWithDues = false,
  } = safeOptions;

  const errors = [];

  const cleanTenantId = String(tenantId ?? '').trim();
  if (!cleanTenantId) {
    errors.push('Tenant ID is required');
  }

  const cleanCurrentRoomId = String(currentRoomId ?? '').trim();
  if (!cleanCurrentRoomId) {
    errors.push('Current room ID is required');
  }

  const cleanTargetRoomId = String(targetRoomId ?? '').trim();
  if (!cleanTargetRoomId) {
    errors.push('Target room ID is required');
  }

  if (
    cleanCurrentRoomId &&
    cleanTargetRoomId &&
    cleanCurrentRoomId === cleanTargetRoomId
  ) {
    errors.push('Target room must be different from current room');
  }

  const availableBeds = Math.max(0, Math.floor(Number(targetAvailableBeds) || 0));
  if (availableBeds < 1) {
    errors.push('Target room has no available beds');
  }

  const dues = Math.max(0, Number(pendingDues) || 0);
  if (dues > 0 && !Boolean(allowTransferWithDues)) {
    errors.push('Clear pending dues before requesting a room transfer');
  }

  return {
    valid: errors.length === 0,
    errors,
    request:
      errors.length === 0
        ? {
            tenantId: cleanTenantId,
            currentRoomId: cleanCurrentRoomId,
            targetRoomId: cleanTargetRoomId,
            status: 'pending',
          }
        : null,
  };
}

/**
 * Calculate prorated mid-month rent upgrade charge or downgrade credit for a room transfer.
 */
export function calculateTransferRentAdjustment(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    currentMonthlyRent = 0,
    targetMonthlyRent = 0,
    remainingDays = 0,
    daysInMonth = 30,
  } = safeOptions;

  const currentRent = Math.max(0, Number(currentMonthlyRent) || 0);
  const targetRent = Math.max(0, Number(targetMonthlyRent) || 0);

  const parsedDaysInMonth = Number(daysInMonth);
  const totalDays =
    Number.isInteger(parsedDaysInMonth) &&
    parsedDaysInMonth >= 28 &&
    parsedDaysInMonth <= 31
      ? parsedDaysInMonth
      : 30;

  const daysCharged = Math.min(
    totalDays,
    Math.max(0, Math.floor(Number(remainingDays) || 0))
  );

  const monthlyDifference = Number((targetRent - currentRent).toFixed(2));
  const adjustmentAmount = Number(
    (((targetRent - currentRent) / totalDays) * daysCharged).toFixed(2)
  );

  let adjustmentType = 'no_change';
  if (adjustmentAmount > 0) {
    adjustmentType = 'upgrade_charge';
  } else if (adjustmentAmount < 0) {
    adjustmentType = 'downgrade_credit';
  }

  return {
    daysCharged,
    monthlyDifference,
    adjustmentAmount,
    absoluteAmount: Number(Math.abs(adjustmentAmount).toFixed(2)),
    adjustmentType,
  };
}

/**
 * Calculate security deposit delta, additional payment due, or refund due on room transfer.
 */
export function calculateTransferDepositAdjustment(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const { currentDeposit = 0, targetDeposit = 0 } = safeOptions;

  const currentDep = Math.max(0, Number(currentDeposit) || 0);
  const targetDep = Math.max(0, Number(targetDeposit) || 0);
  const depositDelta = Number((targetDep - currentDep).toFixed(2));

  return {
    currentDeposit: Number(currentDep.toFixed(2)),
    targetDeposit: Number(targetDep.toFixed(2)),
    depositDelta,
    additionalDepositRequired: Number(Math.max(0, depositDelta).toFixed(2)),
    depositRefundDue: Number(Math.max(0, -depositDelta).toFixed(2)),
  };
}
