const toNonNegativeFinite = (value) => {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : 0;
};

/**
 * Calculates itemized and total move-in payable amounts with capped discounts.
 */
export const calculateMoveInCost = ({
  monthlyRent = 0,
  securityDeposit = 0,
  maintenanceFee = 0,
  discount = 0,
} = {}) => {
  const safeRent = toNonNegativeFinite(monthlyRent);
  const safeDeposit = toNonNegativeFinite(securityDeposit);
  const safeMaintenance = toNonNegativeFinite(maintenanceFee);
  const safeDiscount = toNonNegativeFinite(discount);

  const subtotal = safeRent + safeDeposit + safeMaintenance;
  const appliedDiscount = Math.min(subtotal, safeDiscount);
  const totalMoveInPayable = Number((subtotal - appliedDiscount).toFixed(2));

  return {
    monthlyRent: safeRent,
    securityDeposit: safeDeposit,
    maintenanceFee: safeMaintenance,
    appliedDiscount,
    totalMoveInPayable,
  };
};

/**
 * Calculates pro-rata rent for a partial month, rounded to the nearest integer.
 */
export const calculateProRataRent = ({
  monthlyRent = 0,
  remainingDays = 0,
  daysInMonth = 30,
} = {}) => {
  const safeRent = toNonNegativeFinite(monthlyRent);
  const rawDaysInMonth = Number(daysInMonth);
  const safeDaysInMonth = Number.isFinite(rawDaysInMonth)
    ? Math.max(1, Math.floor(rawDaysInMonth || 30))
    : 30;

  const rawRemaining = Number(remainingDays);
  const safeRemainingDays = Number.isFinite(rawRemaining)
    ? Math.min(safeDaysInMonth, Math.max(0, rawRemaining))
    : 0;

  return Math.round((safeRent / safeDaysInMonth) * safeRemainingDays);
};
