import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_TICKET_CATEGORIES,
  VALID_TICKET_PRIORITIES,
  SLA_HOURS_BY_PRIORITY,
  canTransitionTicketStatus,
  validateMaintenanceTicket,
  evaluateTicketSla,
} from '../src/utils/maintenanceHelper.js';

describe('maintenanceHelper Utility', () => {
  test('canTransitionTicketStatus allows valid transitions and normalizes casing/whitespace', () => {
    assert.equal(canTransitionTicketStatus('open', 'in_progress'), true);
    assert.equal(canTransitionTicketStatus('open', 'resolved'), true);
    assert.equal(canTransitionTicketStatus('open', 'closed'), true);
    assert.equal(canTransitionTicketStatus('in_progress', 'resolved'), true);
    assert.equal(canTransitionTicketStatus('in_progress', 'closed'), true);
    assert.equal(canTransitionTicketStatus('resolved', 'closed'), true);
    assert.equal(canTransitionTicketStatus('resolved', 'open'), true);
    assert.equal(canTransitionTicketStatus(' OPEN ', 'In_Progress'), true);
  });

  test('canTransitionTicketStatus rejects terminal, illegal, unknown, and missing transitions', () => {
    assert.equal(canTransitionTicketStatus('closed', 'open'), false);
    assert.equal(canTransitionTicketStatus('closed', 'in_progress'), false);
    assert.equal(canTransitionTicketStatus('open', 'open'), false);
    assert.equal(canTransitionTicketStatus('unknown', 'resolved'), false);
    assert.equal(canTransitionTicketStatus(null, 'resolved'), false);
    assert.equal(canTransitionTicketStatus('open', undefined), false);
  });

  test('validateMaintenanceTicket accepts and normalizes valid ticket payloads', () => {
    assert.ok(VALID_TICKET_CATEGORIES.includes('wifi'));
    assert.ok(VALID_TICKET_PRIORITIES.includes('urgent'));

    const result = validateMaintenanceTicket({
      title: '  Wi-Fi router offline  ',
      category: '  WIFI ',
      priority: ' Urgent ',
      description: '  Router on 2nd floor has no signal since morning.  ',
    });

    assert.deepEqual(result, {
      valid: true,
      errors: [],
      normalized: {
        title: 'Wi-Fi router offline',
        category: 'wifi',
        priority: 'urgent',
        description: 'Router on 2nd floor has no signal since morning.',
      },
    });
  });

  test('validateMaintenanceTicket collects descriptive errors for invalid fields', () => {
    const result = validateMaintenanceTicket({
      title: '  Leak ',
      category: 'roofing',
      priority: 'critical',
      description: 'x'.repeat(1001),
    });

    assert.equal(result.valid, false);
    assert.deepEqual(result.errors, [
      'Ticket title must be at least 5 characters',
      'Invalid maintenance category',
      'Priority must be low, medium, high, or urgent',
      'Description cannot exceed 1000 characters',
    ]);
  });

  test('evaluateTicketSla handles invalid timestamps and computes SLA deadlines across priorities', () => {
    assert.deepEqual(evaluateTicketSla({}), {
      valid: false,
      error: 'Valid createdAt timestamp is required',
    });
    assert.deepEqual(evaluateTicketSla({ createdAt: 'invalid-date' }), {
      valid: false,
      error: 'Valid createdAt timestamp is required',
    });

    const createdAt = '2026-12-09T00:00:00.000Z';
    const expectedDeadlines = {
      urgent: '2026-12-09T04:00:00.000Z',
      high: '2026-12-09T12:00:00.000Z',
      medium: '2026-12-10T00:00:00.000Z',
      low: '2026-12-12T00:00:00.000Z',
    };

    for (const [priority, slaHours] of Object.entries(SLA_HOURS_BY_PRIORITY)) {
      const res = evaluateTicketSla(
        { createdAt, priority, status: 'open' },
        new Date(expectedDeadlines[priority])
      );
      assert.deepEqual(res, {
        valid: true,
        priority,
        slaHours,
        deadline: expectedDeadlines[priority],
        isOverdue: false,
        hoursOverdue: 0,
      });
    }
  });

  test('evaluateTicketSla detects overdue open/in_progress tickets and exempts resolved/closed tickets', () => {
    const createdAt = '2026-12-09T00:00:00.000Z';
    const afterUrgentDeadline = new Date('2026-12-09T06:45:00.000Z'); // 2.75 -> 2.8 hours overdue

    assert.deepEqual(
      evaluateTicketSla({ createdAt, priority: 'urgent', status: 'open' }, afterUrgentDeadline),
      {
        valid: true,
        priority: 'urgent',
        slaHours: 4,
        deadline: '2026-12-09T04:00:00.000Z',
        isOverdue: true,
        hoursOverdue: 2.8,
      }
    );

    assert.equal(
      evaluateTicketSla(
        { createdAt, priority: 'urgent', status: 'in_progress' },
        afterUrgentDeadline
      ).isOverdue,
      true
    );

    for (const doneStatus of ['resolved', 'closed']) {
      assert.deepEqual(
        evaluateTicketSla(
          { createdAt, priority: 'urgent', status: doneStatus },
          afterUrgentDeadline
        ),
        {
          valid: true,
          priority: 'urgent',
          slaHours: 4,
          deadline: '2026-12-09T04:00:00.000Z',
          isOverdue: false,
          hoursOverdue: 0,
        }
      );
    }
  });
});
