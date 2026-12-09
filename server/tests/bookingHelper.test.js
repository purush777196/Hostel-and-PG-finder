import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  canTransitionBookingStatus,
  validateVisitSlot,
  buildBookingSummary,
} from '../src/utils/bookingHelper.js';

describe('bookingHelper Utility', () => {
  test('canTransitionBookingStatus allows valid transitions and normalizes casing/whitespace', () => {
    assert.equal(canTransitionBookingStatus('pending', 'confirmed'), true);
    assert.equal(canTransitionBookingStatus('pending', 'rejected'), true);
    assert.equal(canTransitionBookingStatus('pending', 'cancelled'), true);
    assert.equal(canTransitionBookingStatus('confirmed', 'completed'), true);
    assert.equal(canTransitionBookingStatus('confirmed', 'cancelled'), true);
    assert.equal(canTransitionBookingStatus(' PENDING ', 'Confirmed'), true);
  });

  test('canTransitionBookingStatus rejects terminal, illegal, unknown, and missing transitions', () => {
    assert.equal(canTransitionBookingStatus('completed', 'cancelled'), false);
    assert.equal(canTransitionBookingStatus('rejected', 'confirmed'), false);
    assert.equal(canTransitionBookingStatus('cancelled', 'pending'), false);
    assert.equal(canTransitionBookingStatus('pending', 'completed'), false);
    assert.equal(canTransitionBookingStatus('archived', 'confirmed'), false);
    assert.equal(canTransitionBookingStatus(null, 'confirmed'), false);
    assert.equal(canTransitionBookingStatus('pending', undefined), false);
  });

  test('validateVisitSlot validates same-day/future dates and valid time slots', () => {
    const now = new Date('2026-12-10T10:00:00Z');

    assert.deepEqual(
      validateVisitSlot({ preferredDate: '2026-12-10', timeSlot: 'morning' }, now),
      { valid: true, errors: [] }
    );
    assert.deepEqual(
      validateVisitSlot({ preferredDate: '2026-12-15', timeSlot: 'Afternoon' }, now),
      { valid: true, errors: [] }
    );
    assert.deepEqual(
      validateVisitSlot({ preferredDate: '2026-12-12', timeSlot: 'evening' }, now),
      { valid: true, errors: [] }
    );
  });

  test('validateVisitSlot rejects past dates, invalid dates, and invalid time slots', () => {
    const now = new Date('2026-12-10T10:00:00Z');

    const pastRes = validateVisitSlot(
      { preferredDate: '2026-12-09', timeSlot: 'morning' },
      now
    );
    assert.equal(pastRes.valid, false);
    assert.ok(pastRes.errors.includes('Preferred visit date cannot be in the past'));

    const invalidDateAndSlot = validateVisitSlot(
      { preferredDate: 'invalid-date', timeSlot: 'midnight' },
      now
    );
    assert.equal(invalidDateAndSlot.valid, false);
    assert.ok(
      invalidDateAndSlot.errors.includes('A valid preferred visit date is required')
    );
    assert.ok(
      invalidDateAndSlot.errors.includes(
        'Time slot must be morning, afternoon, or evening'
      )
    );

    const missingRes = validateVisitSlot({}, now);
    assert.equal(missingRes.valid, false);
    assert.equal(missingRes.errors.length, 2);
  });

  test('buildBookingSummary normalizes booking fields, defaults, and active flags', () => {
    assert.deepEqual(
      buildBookingSummary({
        type: 'bed_booking',
        status: 'confirmed',
        tenantName: '  Asha Rao  ',
        roomType: '  2-sharing  ',
      }),
      {
        type: 'bed_booking',
        status: 'confirmed',
        tenantName: 'Asha Rao',
        roomType: '2-sharing',
        isActive: true,
      }
    );

    assert.deepEqual(buildBookingSummary({}), {
      type: 'visit',
      status: 'pending',
      tenantName: 'Guest',
      roomType: 'Standard',
      isActive: true,
    });

    assert.deepEqual(
      buildBookingSummary({
        type: 'unknown',
        status: 'unknown',
        tenantName: '   ',
        roomType: '',
      }),
      {
        type: 'visit',
        status: 'pending',
        tenantName: 'Guest',
        roomType: 'Standard',
        isActive: true,
      }
    );

    for (const terminalStatus of ['completed', 'rejected', 'cancelled']) {
      const summary = buildBookingSummary({ status: terminalStatus });
      assert.equal(summary.status, terminalStatus);
      assert.equal(summary.isActive, false);
    }
  });
});
