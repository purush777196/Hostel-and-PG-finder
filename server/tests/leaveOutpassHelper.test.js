import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_LEAVE_REASONS,
  VALID_OUTPASS_STATUSES,
  validateLeaveOutpassRequest,
  summarizeNightRollCall,
} from '../src/utils/leaveOutpassHelper.js';

describe('leaveOutpassHelper Utility', () => {
  test('exports expected leave reason and outpass status constants', () => {
    assert.deepEqual(VALID_LEAVE_REASONS, [
      'home_visit',
      'medical',
      'academic',
      'personal',
      'emergency',
    ]);
    assert.deepEqual(VALID_OUTPASS_STATUSES, [
      'pending',
      'approved',
      'checked_out',
      'returned',
      'rejected',
      'overdue',
    ]);
  });

  test('validateLeaveOutpassRequest accepts short leaves by default and longer leaves with guardian approval', () => {
    const shortLeave = validateLeaveOutpassRequest({
      tenantId: ' tenant-101 ',
      roomNumber: ' 203-B ',
      departureTime: '2026-12-10T10:00:00Z',
      expectedReturnTime: '2026-12-10T22:30:00Z',
    });

    assert.deepEqual(shortLeave, {
      valid: true,
      errors: [],
      outpass: {
        tenantId: 'tenant-101',
        roomNumber: '203-B',
        reason: 'personal',
        departureTime: '2026-12-10T10:00:00.000Z',
        expectedReturnTime: '2026-12-10T22:30:00.000Z',
        durationHours: 12.5,
        guardianApproved: false,
        status: 'pending',
      },
    });

    const longLeaveApproved = validateLeaveOutpassRequest({
      tenantId: 'tenant-202',
      roomNumber: '305',
      reason: ' HOME_VISIT ',
      departureTime: '2026-12-10T08:00:00Z',
      expectedReturnTime: '2026-12-13T08:00:00Z',
      guardianApproved: true,
    });

    assert.deepEqual(longLeaveApproved, {
      valid: true,
      errors: [],
      outpass: {
        tenantId: 'tenant-202',
        roomNumber: '305',
        reason: 'home_visit',
        departureTime: '2026-12-10T08:00:00.000Z',
        expectedReturnTime: '2026-12-13T08:00:00.000Z',
        durationHours: 72,
        guardianApproved: true,
        status: 'pending',
      },
    });
  });

  test('validateLeaveOutpassRequest rejects invalid fields, reversed timestamps, and unapproved long leaves', () => {
    const invalidFields = validateLeaveOutpassRequest({
      tenantId: '   ',
      roomNumber: '',
      reason: 'vacation',
      departureTime: 'invalid-departure',
      expectedReturnTime: 'invalid-return',
    });

    assert.equal(invalidFields.valid, false);
    assert.equal(invalidFields.outpass, null);
    assert.deepEqual(invalidFields.errors, [
      'Tenant ID is required',
      'Room number is required',
      'Invalid leave reason',
      'Valid departure timestamp is required',
      'Valid expected return timestamp is required',
    ]);

    const reversedTimes = validateLeaveOutpassRequest({
      tenantId: 'tenant-1',
      roomNumber: '101',
      reason: 'medical',
      departureTime: '2026-12-10T18:00:00Z',
      expectedReturnTime: '2026-12-10T18:00:00Z',
    });

    assert.equal(reversedTimes.valid, false);
    assert.equal(reversedTimes.outpass, null);
    assert.deepEqual(reversedTimes.errors, [
      'Expected return time must be after departure time',
    ]);

    const missingGuardianApproval = validateLeaveOutpassRequest({
      tenantId: 'tenant-1',
      roomNumber: '101',
      reason: 'academic',
      departureTime: '2026-12-10T09:00:00Z',
      expectedReturnTime: '2026-12-11T15:00:00Z',
      guardianApproved: false,
      requireGuardianOverHours: 24,
    });

    assert.equal(missingGuardianApproval.valid, false);
    assert.equal(missingGuardianApproval.outpass, null);
    assert.deepEqual(missingGuardianApproval.errors, [
      'Guardian approval is required for leaves exceeding 24 hours',
    ]);
  });

  test('summarizeNightRollCall rejects invalid reference timestamp and handles non-array outpasses', () => {
    assert.deepEqual(
      summarizeNightRollCall({ totalActiveResidents: 20, outpasses: [] }, 'invalid-date'),
      { valid: false, error: 'Valid reference timestamp is required' }
    );

    assert.deepEqual(
      summarizeNightRollCall(
        { totalActiveResidents: 20, outpasses: null },
        new Date('2026-12-10T22:00:00Z')
      ),
      {
        valid: true,
        totalActiveResidents: 20,
        awayCount: 0,
        overdueReturnCount: 0,
        expectedInHostelCount: 20,
      }
    );
  });

  test('summarizeNightRollCall filters active outpasses, deduplicates tenants, counts overdue returns, and clamps counts', () => {
    const now = new Date('2026-12-10T22:30:00Z');

    const rollCall = summarizeNightRollCall(
      {
        totalActiveResidents: 10,
        outpasses: [
          // Checked out and within expectedReturnTime
          {
            tenantId: 't1',
            status: 'checked_out',
            expectedReturnTime: '2026-12-11T09:00:00Z',
          },
          // Duplicate checked_out for t1 should count once
          {
            id: ' t1 ',
            status: 'CHECKED_OUT',
            expectedReturnTime: '2026-12-11T10:00:00Z',
          },
          // Checked out past expectedReturnTime -> counts as away and overdue
          {
            tenantId: 't2',
            status: 'checked_out',
            expectedReturnTime: '2026-12-10T21:00:00Z',
          },
          // Explicitly marked overdue -> counts as away and overdue
          {
            tenantId: 't3',
            status: 'overdue',
            expectedReturnTime: '2026-12-11T08:00:00Z',
          },
          // Non-away statuses & malformed entries ignored
          { tenantId: 't4', status: 'pending', expectedReturnTime: '2026-12-10T20:00:00Z' },
          { tenantId: 't5', status: 'approved', expectedReturnTime: '2026-12-11T08:00:00Z' },
          { tenantId: 't6', status: 'returned', expectedReturnTime: '2026-12-10T18:00:00Z' },
          { tenantId: 't7', status: 'rejected', expectedReturnTime: '2026-12-10T18:00:00Z' },
          { tenantId: '   ', status: 'checked_out' },
          null,
          'invalid',
        ],
      },
      now
    );

    assert.deepEqual(rollCall, {
      valid: true,
      totalActiveResidents: 10,
      awayCount: 3,
      overdueReturnCount: 2,
      expectedInHostelCount: 7,
    });

    const clamped = summarizeNightRollCall(
      {
        totalActiveResidents: 1,
        outpasses: [
          { tenantId: 't1', status: 'overdue' },
          { tenantId: 't2', status: 'overdue' },
        ],
      },
      now
    );

    assert.deepEqual(clamped, {
      valid: true,
      totalActiveResidents: 1,
      awayCount: 1,
      overdueReturnCount: 1,
      expectedInHostelCount: 0,
    });
  });
});
