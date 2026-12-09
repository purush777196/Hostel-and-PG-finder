import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_VISITOR_RELATIONS,
  VALID_PASS_STATUSES,
  validateVisitorRequest,
  evaluateGateCurfewStatus,
} from '../src/utils/visitorPassHelper.js';

describe('visitorPassHelper Utility', () => {
  test('exports expected visitor relations and pass statuses constants', () => {
    assert.deepEqual(VALID_VISITOR_RELATIONS, [
      'parent',
      'sibling',
      'friend',
      'guardian',
      'other',
    ]);
    assert.deepEqual(VALID_PASS_STATUSES, [
      'pending',
      'approved',
      'checked_in',
      'checked_out',
      'rejected',
      'expired',
    ]);
  });

  test('validateVisitorRequest normalizes valid daytime requests and strips phone formatting', () => {
    const withHyphens = validateVisitorRequest({
      visitorName: '  Rahul Sharma  ',
      relation: ' Parent ',
      phone: '98765-43210',
      visitDate: '2026-12-15T10:00:00Z',
    });

    assert.deepEqual(withHyphens, {
      valid: true,
      errors: [],
      normalized: {
        visitorName: 'Rahul Sharma',
        relation: 'parent',
        phone: '9876543210',
        visitDate: '2026-12-15T10:00:00.000Z',
        expectedDurationHours: 2,
        isOvernight: false,
      },
    });

    const withSpaces = validateVisitorRequest({
      visitorName: 'Anita Verma',
      relation: 'SIBLING',
      phone: '98765 43210',
      visitDate: '2026-12-16T09:30:00Z',
      expectedDurationHours: 5,
    });

    assert.equal(withSpaces.valid, true);
    assert.equal(withSpaces.normalized.phone, '9876543210');
    assert.equal(withSpaces.normalized.relation, 'sibling');
    assert.equal(withSpaces.normalized.expectedDurationHours, 5);
  });

  test('validateVisitorRequest enforces overnight guest rules and collects errors for invalid fields', () => {
    const allowedOvernight = validateVisitorRequest({
      visitorName: 'Suresh Kumar',
      relation: 'guardian',
      phone: '9123456789',
      visitDate: '2026-12-20T18:00:00Z',
      expectedDurationHours: 24,
      isOvernight: true,
      allowOvernightGuests: true,
    });

    assert.equal(allowedOvernight.valid, true);
    assert.equal(allowedOvernight.normalized.expectedDurationHours, 24);
    assert.equal(allowedOvernight.normalized.isOvernight, true);

    const disallowedOvernight = validateVisitorRequest({
      visitorName: 'Suresh Kumar',
      relation: 'guardian',
      phone: '9123456789',
      visitDate: '2026-12-20T18:00:00Z',
      expectedDurationHours: 14,
      isOvernight: true,
      allowOvernightGuests: false,
    });

    assert.equal(disallowedOvernight.valid, false);
    assert.equal(disallowedOvernight.normalized, null);
    assert.deepEqual(disallowedOvernight.errors, [
      'Overnight guests are not permitted at this PG',
    ]);

    const multipleInvalid = validateVisitorRequest({
      visitorName: 'A',
      relation: 'colleague',
      phone: '12345',
      visitDate: 'invalid-date',
      expectedDurationHours: 25,
    });

    assert.equal(multipleInvalid.valid, false);
    assert.equal(multipleInvalid.normalized, null);
    assert.deepEqual(multipleInvalid.errors, [
      'Visitor name must be at least 2 characters',
      'Invalid visitor relation',
      'Valid 10-digit phone number is required',
      'Valid visit date is required',
      'Expected duration must be between 1 and 24 hours',
    ]);

    const daytimeTooLong = validateVisitorRequest({
      visitorName: 'Meera Nair',
      relation: 'friend',
      phone: '9876543210',
      visitDate: '2026-12-20T08:00:00Z',
      expectedDurationHours: 14,
      isOvernight: false,
    });

    assert.equal(daytimeTooLong.valid, false);
    assert.equal(daytimeTooLong.normalized, null);
    assert.deepEqual(daytimeTooLong.errors, ['Daytime visits cannot exceed 12 hours']);
  });

  test('evaluateGateCurfewStatus rejects missing or invalid timestamps', () => {
    const invalidCases = [
      evaluateGateCurfewStatus({}),
      evaluateGateCurfewStatus({ checkInTime: 'invalid-date' }),
      evaluateGateCurfewStatus({
        checkInTime: '2026-12-10T10:00:00Z',
        checkOutTime: 'bad-checkout',
      }),
      evaluateGateCurfewStatus(
        { checkInTime: '2026-12-10T10:00:00Z', checkOutTime: null },
        'bad-now'
      ),
    ];

    for (const res of invalidCases) {
      assert.deepEqual(res, {
        valid: false,
        error: 'Valid check-in and reference timestamps are required',
      });
    }
  });

  test('evaluateGateCurfewStatus evaluates on-time checkouts and now fallback accurately', () => {
    const exactBoundary = evaluateGateCurfewStatus({
      checkInTime: '2026-12-10T14:00:00Z',
      checkOutTime: '2026-12-10T22:15:00Z',
      curfewHour: 22,
      graceMinutes: 15,
    });

    assert.deepEqual(exactBoundary, {
      valid: true,
      isLate: false,
      minutesLate: 0,
      curfewDeadline: '2026-12-10T22:15:00.000Z',
    });

    const fallbackNowOnTime = evaluateGateCurfewStatus(
      {
        checkInTime: '2026-12-10T14:00:00Z',
        checkOutTime: null,
        curfewHour: 21,
        graceMinutes: 30,
      },
      new Date('2026-12-10T21:10:00Z')
    );

    assert.deepEqual(fallbackNowOnTime, {
      valid: true,
      isLate: false,
      minutesLate: 0,
      curfewDeadline: '2026-12-10T21:30:00.000Z',
    });
  });

  test('evaluateGateCurfewStatus computes ceiling minutesLate and falls back for invalid curfew settings', () => {
    const slightlyLate = evaluateGateCurfewStatus({
      checkInTime: '2026-12-10T12:00:00Z',
      checkOutTime: '2026-12-10T22:15:10Z',
      curfewHour: 22,
      graceMinutes: 15,
    });

    assert.deepEqual(slightlyLate, {
      valid: true,
      isLate: true,
      minutesLate: 1,
      curfewDeadline: '2026-12-10T22:15:00.000Z',
    });

    const fallbackDefaultsLate = evaluateGateCurfewStatus({
      checkInTime: '2026-12-10T12:00:00Z',
      checkOutTime: '2026-12-10T22:25:30Z',
      curfewHour: 25,
      graceMinutes: -10,
    });

    assert.deepEqual(fallbackDefaultsLate, {
      valid: true,
      isLate: true,
      minutesLate: 26,
      curfewDeadline: '2026-12-10T22:00:00.000Z',
    });
  });
});
