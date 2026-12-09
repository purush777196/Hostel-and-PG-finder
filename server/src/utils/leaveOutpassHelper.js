export const VALID_LEAVE_REASONS = [
  'home_visit',
  'medical',
  'academic',
  'personal',
  'emergency',
];

export const VALID_OUTPASS_STATUSES = [
  'pending',
  'approved',
  'checked_out',
  'returned',
  'rejected',
  'overdue',
];

const MS_PER_HOUR = 3600000;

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

/**
 * Validate and normalize a resident leave/outpass request and guardian approval threshold.
 */
export function validateLeaveOutpassRequest(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    tenantId,
    roomNumber,
    reason = 'personal',
    departureTime,
    expectedReturnTime,
    guardianApproved = false,
    requireGuardianOverHours = 24,
  } = safeOptions;

  const errors = [];

  const cleanTenantId = String(tenantId ?? '').trim();
  if (!cleanTenantId) {
    errors.push('Tenant ID is required');
  }

  const cleanRoom = String(roomNumber ?? '').trim();
  if (!cleanRoom) {
    errors.push('Room number is required');
  }

  const cleanReason = String(reason ?? 'personal').trim().toLowerCase();
  if (!VALID_LEAVE_REASONS.includes(cleanReason)) {
    errors.push('Invalid leave reason');
  }

  const depDate = parseValidDate(departureTime);
  if (!depDate) {
    errors.push('Valid departure timestamp is required');
  }

  const retDate = parseValidDate(expectedReturnTime);
  if (!retDate) {
    errors.push('Valid expected return timestamp is required');
  }

  const hasValidRange = Boolean(depDate && retDate);
  if (hasValidRange && retDate.getTime() <= depDate.getTime()) {
    errors.push('Expected return time must be after departure time');
  }

  const guardianThreshold =
    requireGuardianOverHours === undefined || requireGuardianOverHours === null
      ? 24
      : Math.max(0, Math.floor(Number(requireGuardianOverHours) || 0));
  const approvedByGuardian = Boolean(guardianApproved);

  const durationHours =
    hasValidRange && retDate.getTime() > depDate.getTime()
      ? Number(((retDate.getTime() - depDate.getTime()) / MS_PER_HOUR).toFixed(1))
      : null;

  if (durationHours !== null && durationHours > guardianThreshold && !approvedByGuardian) {
    errors.push(
      `Guardian approval is required for leaves exceeding ${guardianThreshold} hours`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    outpass:
      errors.length === 0
        ? {
            tenantId: cleanTenantId,
            roomNumber: cleanRoom,
            reason: cleanReason,
            departureTime: depDate.toISOString(),
            expectedReturnTime: retDate.toISOString(),
            durationHours,
            guardianApproved: approvedByGuardian,
            status: 'pending',
          }
        : null,
  };
}

/**
 * Summarize resident headcount away, overdue returns, and expected in-hostel count for night roll-call.
 */
export function summarizeNightRollCall(options = {}, now = new Date()) {
  const safeOptions = isPlainObject(options) ? options : {};
  const { totalActiveResidents = 0, outpasses = [] } = safeOptions;

  const refNow = parseValidDate(now);
  if (!refNow) {
    return { valid: false, error: 'Valid reference timestamp is required' };
  }

  const totalResidents = Math.max(0, Math.floor(Number(totalActiveResidents) || 0));
  const awayTenantIds = new Set();
  const overdueTenantIds = new Set();

  for (const item of Array.isArray(outpasses) ? outpasses : []) {
    if (!isPlainObject(item)) {
      continue;
    }

    const cleanTenantId = String(item.tenantId ?? item.id ?? '').trim();
    if (!cleanTenantId) {
      continue;
    }

    const status = String(item.status ?? '').trim().toLowerCase();
    if (status !== 'checked_out' && status !== 'overdue') {
      continue;
    }

    awayTenantIds.add(cleanTenantId);

    const retDate = parseValidDate(item.expectedReturnTime);
    if (
      status === 'overdue' ||
      (retDate && refNow.getTime() > retDate.getTime())
    ) {
      overdueTenantIds.add(cleanTenantId);
    }
  }

  const awayCount = Math.min(totalResidents, awayTenantIds.size);
  const overdueReturnCount = Math.min(awayCount, overdueTenantIds.size);
  const expectedInHostelCount = Math.max(0, totalResidents - awayCount);

  return {
    valid: true,
    totalActiveResidents: totalResidents,
    awayCount,
    overdueReturnCount,
    expectedInHostelCount,
  };
}
