export const NOTIFICATION_TYPES = [
  'rent_due',
  'rent_overdue',
  'visit_scheduled',
  'visit_confirmed',
  'maintenance_update',
  'price_drop',
  'verification_update',
];

export const NOTIFICATION_CHANNELS = ['in_app', 'email', 'sms'];

const MS_PER_DAY = 86400000;

function toUtcMidnight(date) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function normalizeChannels(channels) {
  if (channels === undefined) {
    return ['in_app'];
  }
  if (!Array.isArray(channels)) {
    return [];
  }

  const seen = new Set();
  const normalized = [];
  for (const channel of channels) {
    if (typeof channel !== 'string') {
      continue;
    }
    const clean = channel.trim().toLowerCase();
    if (NOTIFICATION_CHANNELS.includes(clean) && !seen.has(clean)) {
      seen.add(clean);
      normalized.push(clean);
    }
  }
  return normalized;
}

/**
 * Validate and build a normalized notification payload ready for persistence/dispatch.
 */
export function buildNotificationPayload(options = {}) {
  const safeOptions = options && typeof options === 'object' && !Array.isArray(options) ? options : {};
  const { type, recipientId, title, message, metadata = {}, channels } = safeOptions;

  const errors = [];

  const cleanRecipientId = String(recipientId ?? '').trim();
  if (!cleanRecipientId) {
    errors.push('Recipient ID is required');
  }

  const cleanType = String(type ?? '').trim().toLowerCase();
  if (!NOTIFICATION_TYPES.includes(cleanType)) {
    errors.push('Invalid notification type');
  }

  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  if (cleanTitle.length < 3) {
    errors.push('Notification title must be at least 3 characters');
  }

  const cleanMessage = typeof message === 'string' ? message.trim() : '';
  if (cleanMessage.length < 5) {
    errors.push('Notification message must be at least 5 characters');
  }

  const normalizedChannels = normalizeChannels(channels);
  if (normalizedChannels.length === 0) {
    errors.push('At least one valid delivery channel is required');
  }

  const cleanMetadata =
    metadata && typeof metadata === 'object' && !Array.isArray(metadata) ? metadata : {};

  return {
    valid: errors.length === 0,
    errors,
    payload:
      errors.length === 0
        ? {
            recipientId: cleanRecipientId,
            type: cleanType,
            title: cleanTitle,
            message: cleanMessage,
            channels: normalizedChannels,
            metadata: cleanMetadata,
            read: false,
          }
        : null,
  };
}

/**
 * Summarize total and unread notification counts, grouped by notification type.
 */
export function summarizeUnreadNotifications(notifications = []) {
  const unreadByType = Object.fromEntries(NOTIFICATION_TYPES.map((type) => [type, 0]));
  const items = (Array.isArray(notifications) ? notifications : []).filter(
    (item) => item && typeof item === 'object' && !Array.isArray(item)
  );

  let unreadCount = 0;
  for (const item of items) {
    if (item.read !== true) {
      unreadCount += 1;
      const type = typeof item.type === 'string' ? item.type.trim().toLowerCase() : '';
      if (NOTIFICATION_TYPES.includes(type)) {
        unreadByType[type] += 1;
      }
    }
  }

  return {
    totalCount: items.length,
    unreadCount,
    unreadByType,
  };
}

/**
 * Determine whether a rent due or overdue reminder should be triggered for a given date.
 */
export function shouldTriggerRentReminder(options = {}, now = new Date()) {
  const safeOptions = options && typeof options === 'object' && !Array.isArray(options) ? options : {};
  const { dueDate, isPaid = false, remindDaysBefore = 3 } = safeOptions;

  const parsedDue = new Date(dueDate);
  const parsedNow = new Date(now);
  if (!dueDate || Number.isNaN(parsedDue.getTime()) || Number.isNaN(parsedNow.getTime())) {
    return { valid: false, error: 'Valid due date is required' };
  }

  const daysUntilDue = Math.floor(
    (toUtcMidnight(parsedDue) - toUtcMidnight(parsedNow)) / MS_PER_DAY
  );

  if (Boolean(isPaid)) {
    return {
      valid: true,
      shouldSend: false,
      reminderType: null,
      daysUntilDue,
    };
  }

  const leadDays = Math.max(0, Math.floor(Number(remindDaysBefore) || 0));

  if (daysUntilDue < 0) {
    return {
      valid: true,
      shouldSend: true,
      reminderType: 'rent_overdue',
      daysUntilDue,
    };
  }

  if (daysUntilDue <= leadDays) {
    return {
      valid: true,
      shouldSend: true,
      reminderType: 'rent_due',
      daysUntilDue,
    };
  }

  return {
    valid: true,
    shouldSend: false,
    reminderType: null,
    daysUntilDue,
  };
}
