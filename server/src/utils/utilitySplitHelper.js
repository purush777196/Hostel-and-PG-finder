function hasFiniteNumericValue(value) {
  if (
    value === undefined ||
    value === null ||
    typeof value === 'boolean' ||
    typeof value === 'object' ||
    (typeof value === 'string' && value.trim() === '')
  ) {
    return false;
  }
  return Number.isFinite(Number(value));
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Calculate electricity/meter consumption, energy charge, and total bill from meter readings.
 */
export function calculateMeterUsage(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    previousReading,
    currentReading,
    ratePerUnit = 8,
    freeUnits = 0,
    fixedCharge = 0,
  } = safeOptions;

  if (!hasFiniteNumericValue(previousReading) || !hasFiniteNumericValue(currentReading)) {
    return { valid: false, error: 'Valid non-negative meter readings are required' };
  }

  const prev = Number(previousReading);
  const curr = Number(currentReading);
  if (prev < 0 || curr < 0) {
    return { valid: false, error: 'Valid non-negative meter readings are required' };
  }

  if (curr < prev) {
    return {
      valid: false,
      error: 'Current meter reading cannot be less than previous reading',
    };
  }

  const rate = Math.max(0, Number(ratePerUnit) || 0);
  const free = Math.max(0, Number(freeUnits) || 0);
  const fixed = Math.max(0, Number(fixedCharge) || 0);

  const unitsConsumed = Number((curr - prev).toFixed(2));
  const billableUnits = Number(Math.max(0, unitsConsumed - free).toFixed(2));
  const energyCharge = Number((billableUnits * rate).toFixed(2));
  const normalizedFixed = Number(fixed.toFixed(2));
  const totalBill = Number((energyCharge + fixed).toFixed(2));

  return {
    valid: true,
    unitsConsumed,
    billableUnits,
    energyCharge,
    fixedCharge: normalizedFixed,
    totalBill,
  };
}

/**
 * Split a utility bill equally or pro-rata by daysStayed with exact cent rounding.
 */
export function splitUtilityBill(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const { totalAmount = 0, occupants = [] } = safeOptions;

  const amount = Number(Math.max(0, Number(totalAmount) || 0).toFixed(2));
  const validOccupants = (Array.isArray(occupants) ? occupants : [])
    .filter(isPlainObject)
    .map((item) => ({
      item,
      tenantId: String(item.tenantId ?? item.id ?? '').trim(),
    }))
    .filter((entry) => entry.tenantId.length > 0);

  if (validOccupants.length === 0) {
    return { totalAmount: amount, shares: [], unallocatedAmount: amount };
  }

  const useProRataWeights = validOccupants.some(({ item }) =>
    hasFiniteNumericValue(item.daysStayed)
  );

  const weighted = validOccupants.map(({ item, tenantId }) => ({
    tenantId,
    weight: useProRataWeights ? Math.max(0, Number(item.daysStayed) || 0) : 1,
  }));

  const totalWeight = weighted.reduce((sum, entry) => sum + entry.weight, 0);
  if (totalWeight <= 0) {
    return {
      totalAmount: amount,
      shares: weighted.map((entry) => ({
        tenantId: entry.tenantId,
        weight: 0,
        shareAmount: 0,
      })),
      unallocatedAmount: amount,
    };
  }

  const totalCents = Math.round(amount * 100);
  const centAllocations = weighted.map((entry) =>
    Math.floor((totalCents * entry.weight) / totalWeight)
  );
  const allocatedSum = centAllocations.reduce((sum, cents) => sum + cents, 0);
  let remainderCents = totalCents - allocatedSum;

  for (let i = 0; i < weighted.length && remainderCents > 0; i += 1) {
    if (weighted[i].weight > 0) {
      centAllocations[i] += 1;
      remainderCents -= 1;
    }
  }

  const shares = weighted.map((entry, index) => ({
    tenantId: entry.tenantId,
    weight: entry.weight,
    shareAmount: Number((centAllocations[index] / 100).toFixed(2)),
  }));

  return {
    totalAmount: amount,
    shares,
    unallocatedAmount: 0,
  };
}
