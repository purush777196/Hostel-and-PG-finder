export const VALID_INVOICE_STATUSES = [
  'pending',
  'paid',
  'overdue',
  'partially_paid',
];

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

const resolveInvoiceStatus = (paid, balanceDue, isOverdue) => {
  if (balanceDue === 0) return 'paid';
  if (paid > 0 && balanceDue > 0) return 'partially_paid';
  if (paid === 0 && balanceDue > 0 && Boolean(isOverdue)) return 'overdue';
  return 'pending';
};

/**
 * Calculates days past due, chargeable late days after grace period, and capped late fee.
 */
export const calculateLateFee = ({
  dueDate,
  paymentDate = new Date(),
  gracePeriodDays = 5,
  dailyLateFee = 50,
  maxLateFee = 1000,
} = {}) => {
  const dueUtc = parseUtcMidnight(dueDate);
  if (dueUtc === null) {
    return { valid: false, error: 'Valid due date is required' };
  }

  const payUtc = parseUtcMidnight(paymentDate);
  if (payUtc === null) {
    return { valid: false, error: 'Valid payment date is required' };
  }

  const daysPastDue = Math.max(0, Math.floor((payUtc - dueUtc) / MS_PER_DAY));
  const grace = Math.max(0, Math.floor(toNonNegativeFinite(gracePeriodDays)));
  const daily = toNonNegativeFinite(dailyLateFee);
  const cap =
    maxLateFee === null || maxLateFee === undefined
      ? Infinity
      : toNonNegativeFinite(maxLateFee);

  const chargeableLateDays = Math.max(0, daysPastDue - grace);
  const lateFeeAmount = Number(Math.min(cap, chargeableLateDays * daily).toFixed(2));

  return {
    valid: true,
    daysPastDue,
    chargeableLateDays,
    lateFeeAmount,
  };
};

/**
 * Builds a monthly rent invoice breakdown with net payable, balance due, and status.
 */
export const buildMonthlyInvoiceSummary = ({
  baseRent = 0,
  foodCharges = 0,
  electricityCharges = 0,
  lateFee = 0,
  discount = 0,
  amountPaid = 0,
  isOverdue = false,
} = {}) => {
  const rent = toNonNegativeFinite(baseRent);
  const food = toNonNegativeFinite(foodCharges);
  const electricity = toNonNegativeFinite(electricityCharges);
  const fee = toNonNegativeFinite(lateFee);
  const disc = toNonNegativeFinite(discount);
  const paid = toNonNegativeFinite(amountPaid);

  const subtotal = Number((rent + food + electricity + fee).toFixed(2));
  const netPayable = Number(Math.max(0, subtotal - disc).toFixed(2));
  const balanceDue = Number(Math.max(0, netPayable - paid).toFixed(2));
  const status = resolveInvoiceStatus(paid, balanceDue, isOverdue);

  return {
    subtotal,
    discount: Number(disc.toFixed(2)),
    netPayable,
    amountPaid: Number(paid.toFixed(2)),
    balanceDue,
    status,
  };
};
