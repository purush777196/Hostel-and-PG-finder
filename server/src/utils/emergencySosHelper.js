export const VALID_BLOOD_GROUPS = [
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
  'unknown',
];

export const VALID_SOS_CATEGORIES = [
  'medical',
  'security',
  'fire',
  'power_hazard',
  'other',
];

export const VALID_SOS_STATUSES = [
  'active',
  'acknowledged',
  'resolved',
  'false_alarm',
];

const MS_PER_MINUTE = 60000;

const SOS_ESCALATION_POLICY = {
  fire: {
    severity: 'critical',
    notifyTargets: [
      'warden',
      'property_owner',
      'emergency_contact',
      'local_emergency_services',
    ],
  },
  medical: {
    severity: 'critical',
    notifyTargets: [
      'warden',
      'property_owner',
      'emergency_contact',
      'local_emergency_services',
    ],
  },
  security: {
    severity: 'high',
    notifyTargets: ['warden', 'property_owner', 'emergency_contact'],
  },
  power_hazard: {
    severity: 'high',
    notifyTargets: ['warden', 'property_owner', 'emergency_contact'],
  },
  other: {
    severity: 'medium',
    notifyTargets: ['warden', 'property_owner'],
  },
};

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
 * Validate and normalize a resident's emergency contact and medical info.
 */
export function validateEmergencyContact(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    tenantId,
    contactName,
    relation,
    phone,
    bloodGroup = 'unknown',
    medicalNotes = '',
  } = safeOptions;

  const errors = [];

  const cleanTenantId = String(tenantId ?? '').trim();
  if (!cleanTenantId) {
    errors.push('Tenant ID is required');
  }

  const cleanName = typeof contactName === 'string' ? contactName.trim() : '';
  if (cleanName.length < 2) {
    errors.push('Emergency contact name must be at least 2 characters');
  }

  const cleanRelation = typeof relation === 'string' ? relation.trim() : '';
  if (cleanRelation.length < 2) {
    errors.push('Contact relation is required');
  }

  const cleanPhone = String(phone ?? '').replace(/[\s-]/g, '');
  if (!/^\d{10}$/.test(cleanPhone)) {
    errors.push('Valid 10-digit emergency phone number is required');
  }

  const rawBlood = String(bloodGroup ?? 'unknown').trim().toLowerCase();
  const normalizedBloodGroup = VALID_BLOOD_GROUPS.find(
    (entry) => entry.toLowerCase() === rawBlood
  );
  if (!normalizedBloodGroup) {
    errors.push('Invalid blood group');
  }

  const cleanNotes = typeof medicalNotes === 'string' ? medicalNotes.trim() : '';
  if (cleanNotes.length > 300) {
    errors.push('Medical notes cannot exceed 300 characters');
  }

  return {
    valid: errors.length === 0,
    errors,
    contact:
      errors.length === 0
        ? {
            tenantId: cleanTenantId,
            contactName: cleanName,
            relation: cleanRelation,
            phone: cleanPhone,
            bloodGroup: normalizedBloodGroup,
            medicalNotes: cleanNotes,
          }
        : null,
  };
}

/**
 * Classify an incoming SOS alert with severity and target escalation recipients.
 */
export function classifySosAlert(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    tenantId,
    roomNumber,
    category = 'other',
    description = '',
    triggeredAt = new Date(),
  } = safeOptions;

  const cleanTenantId = String(tenantId ?? '').trim();
  if (!cleanTenantId) {
    return { valid: false, error: 'Tenant ID is required' };
  }

  const cleanRoom = String(roomNumber ?? '').trim();
  if (!cleanRoom) {
    return { valid: false, error: 'Room number is required' };
  }

  const cleanCategory = String(category ?? 'other').trim().toLowerCase();
  if (!VALID_SOS_CATEGORIES.includes(cleanCategory)) {
    return { valid: false, error: 'Invalid SOS category' };
  }

  const parsedDate = parseValidDate(triggeredAt);
  if (!parsedDate) {
    return { valid: false, error: 'Valid trigger timestamp is required' };
  }

  const cleanDesc = typeof description === 'string' ? description.trim() : '';
  const policy = SOS_ESCALATION_POLICY[cleanCategory];

  return {
    valid: true,
    alert: {
      tenantId: cleanTenantId,
      roomNumber: cleanRoom,
      category: cleanCategory,
      severity: policy.severity,
      description: cleanDesc,
      notifyTargets: [...policy.notifyTargets],
      status: 'active',
      triggeredAt: parsedDate.toISOString(),
    },
  };
}

/**
 * Summarize open SOS alerts ('active' and 'acknowledged') by status, category, and longest wait.
 */
export function summarizeActiveSosAlerts(alerts = [], now = new Date()) {
  const refNow = parseValidDate(now);
  if (!refNow) {
    return { valid: false, error: 'Valid reference timestamp is required' };
  }

  const byCategory = Object.fromEntries(
    VALID_SOS_CATEGORIES.map((category) => [category, 0])
  );

  const openAlerts = (Array.isArray(alerts) ? alerts : []).filter((item) => {
    if (!isPlainObject(item)) {
      return false;
    }
    const status = String(item.status ?? 'active').trim().toLowerCase();
    return status === 'active' || status === 'acknowledged';
  });

  let activeCount = 0;
  let acknowledgedCount = 0;
  let longestOpenMinutes = 0;

  for (const item of openAlerts) {
    const status = String(item.status ?? 'active').trim().toLowerCase();
    if (status === 'active') {
      activeCount += 1;
    } else if (status === 'acknowledged') {
      acknowledgedCount += 1;
    }

    const cat = String(item.category ?? '').trim().toLowerCase();
    if (VALID_SOS_CATEGORIES.includes(cat)) {
      byCategory[cat] += 1;
    }

    const triggerDate = parseValidDate(item.triggeredAt);
    if (triggerDate) {
      const elapsedMinutes = Math.max(
        0,
        Math.floor((refNow.getTime() - triggerDate.getTime()) / MS_PER_MINUTE)
      );
      if (elapsedMinutes > longestOpenMinutes) {
        longestOpenMinutes = elapsedMinutes;
      }
    }
  }

  return {
    valid: true,
    totalOpenCount: openAlerts.length,
    activeCount,
    acknowledgedCount,
    longestOpenMinutes,
    byCategory,
  };
}
