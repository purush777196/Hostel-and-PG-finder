export const VALID_TICKET_CATEGORIES = [
  'plumbing',
  'electrical',
  'wifi',
  'cleaning',
  'furniture',
  'appliance',
  'security',
  'other',
];

export const VALID_TICKET_PRIORITIES = ['low', 'medium', 'high', 'urgent'];

export const VALID_TICKET_STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

export const SLA_HOURS_BY_PRIORITY = {
  urgent: 4,
  high: 12,
  medium: 24,
  low: 72,
};

export const ALLOWED_TICKET_TRANSITIONS = {
  open: ['in_progress', 'resolved', 'closed'],
  in_progress: ['resolved', 'closed'],
  resolved: ['closed', 'open'],
  closed: [],
};

const MS_PER_HOUR = 3600000;

const normalizeToken = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '');

const parseTimestamp = (value) => {
  if (value === undefined || value === null || value === '' || typeof value === 'boolean') {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

/**
 * Checks whether a maintenance ticket status can transition from currentStatus to nextStatus.
 */
export const canTransitionTicketStatus = (currentStatus, nextStatus) => {
  const current = normalizeToken(currentStatus);
  const next = normalizeToken(nextStatus);

  if (!Object.hasOwn(ALLOWED_TICKET_TRANSITIONS, current)) {
    return false;
  }

  return ALLOWED_TICKET_TRANSITIONS[current].includes(next);
};

/**
 * Validates and normalizes a maintenance ticket creation payload.
 */
export const validateMaintenanceTicket = ({
  title,
  category,
  priority = 'medium',
  description = '',
} = {}) => {
  const errors = [];

  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  if (cleanTitle.length < 5) {
    errors.push('Ticket title must be at least 5 characters');
  }

  const cleanCategory = normalizeToken(category);
  if (!VALID_TICKET_CATEGORIES.includes(cleanCategory)) {
    errors.push('Invalid maintenance category');
  }

  const cleanPriority = normalizeToken(priority);
  if (!VALID_TICKET_PRIORITIES.includes(cleanPriority)) {
    errors.push('Priority must be low, medium, high, or urgent');
  }

  const cleanDescription = typeof description === 'string' ? description.trim() : '';
  if (cleanDescription.length > 1000) {
    errors.push('Description cannot exceed 1000 characters');
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized: {
      title: cleanTitle,
      category: cleanCategory,
      priority: cleanPriority,
      description: cleanDescription,
    },
  };
};

/**
 * Evaluates SLA deadline and overdue status for a maintenance ticket.
 */
export const evaluateTicketSla = (
  { createdAt, priority = 'medium', status = 'open' } = {},
  now = new Date()
) => {
  const created = parseTimestamp(createdAt);
  const refNow = parseTimestamp(now);

  if (!created || !refNow) {
    return {
      valid: false,
      error: 'Valid createdAt timestamp is required',
    };
  }

  const rawPriority = normalizeToken(priority);
  const normPriority = VALID_TICKET_PRIORITIES.includes(rawPriority)
    ? rawPriority
    : 'medium';

  const rawStatus = normalizeToken(status);
  const normStatus = VALID_TICKET_STATUSES.includes(rawStatus) ? rawStatus : 'open';

  const slaHours = SLA_HOURS_BY_PRIORITY[normPriority];
  const deadlineMs = created.getTime() + slaHours * MS_PER_HOUR;
  const deadline = new Date(deadlineMs).toISOString();

  let isOverdue = false;
  let hoursOverdue = 0;

  if (
    normStatus !== 'resolved' &&
    normStatus !== 'closed' &&
    refNow.getTime() > deadlineMs
  ) {
    isOverdue = true;
    hoursOverdue = Number(((refNow.getTime() - deadlineMs) / MS_PER_HOUR).toFixed(1));
  }

  return {
    valid: true,
    priority: normPriority,
    slaHours,
    deadline,
    isOverdue,
    hoursOverdue,
  };
};
