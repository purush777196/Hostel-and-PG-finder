export const VALID_ITEM_CONDITIONS = ['good', 'fair', 'damaged', 'missing'];

export const INSPECTION_TYPES = ['move_in', 'move_out', 'routine'];

const CONDITION_SEVERITY = {
  good: 0,
  fair: 1,
  damaged: 2,
  missing: 3,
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

function roundCurrency(value) {
  return Number(Math.max(0, Number(value) || 0).toFixed(2));
}

/**
 * Validate and normalize a room inspection inventory checklist.
 */
export function validateInspectionChecklist(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const {
    roomId,
    tenantId,
    inspectionType = 'move_in',
    items = [],
    inspectedAt = new Date(),
  } = safeOptions;

  const errors = [];

  const cleanRoomId = String(roomId ?? '').trim();
  if (!cleanRoomId) {
    errors.push('Room ID is required');
  }

  const cleanTenantId = String(tenantId ?? '').trim();
  if (!cleanTenantId) {
    errors.push('Tenant ID is required');
  }

  const cleanType = String(inspectionType ?? 'move_in').trim().toLowerCase();
  if (!INSPECTION_TYPES.includes(cleanType)) {
    errors.push('Invalid inspection type');
  }

  const parsedDate = parseValidDate(inspectedAt);
  if (!parsedDate) {
    errors.push('Valid inspection timestamp is required');
  }

  const normalizedItems = [];
  if (!Array.isArray(items) || items.length === 0) {
    errors.push('At least one inventory item is required');
  } else {
    const seenNames = new Set();
    for (const item of items) {
      const itemName =
        isPlainObject(item) && typeof item.name === 'string' ? item.name.trim() : '';
      if (!itemName) {
        errors.push('Each inventory item must have a valid name');
        continue;
      }

      const nameKey = itemName.toLowerCase();
      if (seenNames.has(nameKey)) {
        errors.push('Duplicate inventory item names are not allowed');
        continue;
      }
      seenNames.add(nameKey);

      const condition = String(item.condition ?? '').trim().toLowerCase();
      if (!VALID_ITEM_CONDITIONS.includes(condition)) {
        errors.push(`Invalid condition for item: ${itemName}`);
        continue;
      }

      normalizedItems.push({
        name: itemName,
        condition,
        replacementCost: roundCurrency(item.replacementCost),
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    report:
      errors.length === 0
        ? {
            roomId: cleanRoomId,
            tenantId: cleanTenantId,
            inspectionType: cleanType,
            inspectedAt: parsedDate.toISOString(),
            items: normalizedItems,
          }
        : null,
  };
}

/**
 * Compare move-in and move-out room inventories to detect condition degradation and damage charges.
 */
export function compareRoomInspections(options = {}) {
  const safeOptions = isPlainObject(options) ? options : {};
  const { moveInItems = [], moveOutItems = [] } = safeOptions;

  const baselineMap = new Map();
  for (const item of Array.isArray(moveInItems) ? moveInItems : []) {
    if (!isPlainObject(item) || typeof item.name !== 'string') {
      continue;
    }
    const cleanName = item.name.trim();
    const condition = String(item.condition ?? '').trim().toLowerCase();
    if (!cleanName || !VALID_ITEM_CONDITIONS.includes(condition)) {
      continue;
    }
    baselineMap.set(cleanName.toLowerCase(), {
      condition,
      replacementCost: Math.max(0, Number(item.replacementCost) || 0),
    });
  }

  const itemizedFindings = [];
  for (const item of Array.isArray(moveOutItems) ? moveOutItems : []) {
    if (!isPlainObject(item) || typeof item.name !== 'string') {
      continue;
    }
    const cleanName = item.name.trim();
    const moveOutCondition = String(item.condition ?? '').trim().toLowerCase();
    if (!cleanName || !VALID_ITEM_CONDITIONS.includes(moveOutCondition)) {
      continue;
    }

    const baseline = baselineMap.get(cleanName.toLowerCase());
    const moveInCondition = baseline ? baseline.condition : 'good';
    const cost = Math.max(
      0,
      Number(item.replacementCost ?? baseline?.replacementCost) || 0
    );

    const isDegraded =
      CONDITION_SEVERITY[moveOutCondition] > CONDITION_SEVERITY[moveInCondition];

    let chargeAmount = 0;
    if (isDegraded && moveOutCondition === 'missing') {
      chargeAmount = Number(cost.toFixed(2));
    } else if (isDegraded && moveOutCondition === 'damaged') {
      chargeAmount = Number((cost * 0.5).toFixed(2));
    }

    itemizedFindings.push({
      name: cleanName,
      moveInCondition,
      moveOutCondition,
      isDegraded,
      chargeAmount,
    });
  }

  const degradedCount = itemizedFindings.filter((finding) => finding.isDegraded).length;
  const totalDamageCharge = Number(
    itemizedFindings.reduce((sum, finding) => sum + finding.chargeAmount, 0).toFixed(2)
  );

  return {
    totalItemsChecked: itemizedFindings.length,
    degradedCount,
    totalDamageCharge,
    itemizedFindings,
  };
}
