import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_CLEANING_TYPES,
  VALID_CLEANING_SLOTS,
  VALID_CLEANING_STATUSES,
  validateCleaningRequest,
  summarizeHousekeepingProgress,
} from '../src/utils/housekeepingHelper.js';

describe('housekeepingHelper Utility', () => {
  test('exports expected cleaning type, slot, and status constants', () => {
    assert.deepEqual(VALID_CLEANING_TYPES, [
      'regular',
      'deep_clean',
      'washroom_only',
      'pest_control',
    ]);
    assert.deepEqual(VALID_CLEANING_SLOTS, ['morning', 'afternoon', 'evening']);
    assert.deepEqual(VALID_CLEANING_STATUSES, [
      'scheduled',
      'in_progress',
      'completed',
      'cancelled',
      'skipped',
    ]);
  });

  test('validateCleaningRequest accepts valid requests, applies defaults, and ignores inactive or off-date duplicates', () => {
    const withDefaults = validateCleaningRequest({
      roomId: ' room-101 ',
      tenantId: ' tenant-101 ',
      scheduledDate: '2026-12-10T09:00:00Z',
      existingRequests: [
        {
          roomId: 'room-101',
          scheduledDate: '2026-12-10',
          slot: 'morning',
          status: 'completed',
        },
        {
          roomId: 'room-101',
          scheduledDate: '2026-12-10',
          slot: 'morning',
          status: 'cancelled',
        },
        {
          roomId: 'room-101',
          scheduledDate: '2026-12-10',
          slot: 'morning',
          status: 'skipped',
        },
        {
          roomId: 'room-101',
          scheduledDate: '2026-12-11',
          slot: 'morning',
          status: 'scheduled',
        },
      ],
    });

    assert.deepEqual(withDefaults, {
      valid: true,
      request: {
        roomId: 'room-101',
        tenantId: 'tenant-101',
        scheduledDate: '2026-12-10',
        slot: 'morning',
        cleaningType: 'regular',
        status: 'scheduled',
      },
    });

    const explicitValues = validateCleaningRequest({
      roomId: 'room-202',
      tenantId: 'tenant-202',
      scheduledDate: new Date('2026-12-12T15:00:00Z'),
      slot: ' EVENING ',
      cleaningType: ' Deep_Clean ',
    });

    assert.deepEqual(explicitValues, {
      valid: true,
      request: {
        roomId: 'room-202',
        tenantId: 'tenant-202',
        scheduledDate: '2026-12-12',
        slot: 'evening',
        cleaningType: 'deep_clean',
        status: 'scheduled',
      },
    });
  });

  test('validateCleaningRequest rejects invalid inputs, duplicate active room requests, and full slot capacity', () => {
    assert.deepEqual(
      validateCleaningRequest({
        roomId: '  ',
        tenantId: 't1',
        scheduledDate: '2026-12-10',
      }),
      { valid: false, error: 'Room ID is required' }
    );

    assert.deepEqual(
      validateCleaningRequest({
        roomId: 'r1',
        tenantId: '',
        scheduledDate: '2026-12-10',
      }),
      { valid: false, error: 'Tenant ID is required' }
    );

    assert.deepEqual(
      validateCleaningRequest({
        roomId: 'r1',
        tenantId: 't1',
        scheduledDate: 'invalid-date',
      }),
      { valid: false, error: 'Valid scheduled date is required' }
    );

    assert.deepEqual(
      validateCleaningRequest({
        roomId: 'r1',
        tenantId: 't1',
        scheduledDate: '2026-12-10',
        slot: 'midnight',
      }),
      { valid: false, error: 'Invalid cleaning slot' }
    );

    assert.deepEqual(
      validateCleaningRequest({
        roomId: 'r1',
        tenantId: 't1',
        scheduledDate: '2026-12-10',
        slot: 'morning',
        cleaningType: 'carpet_wash',
      }),
      { valid: false, error: 'Invalid cleaning type' }
    );

    assert.deepEqual(
      validateCleaningRequest({
        roomId: 'room-105',
        tenantId: 't1',
        scheduledDate: '2026-12-10',
        slot: 'afternoon',
        existingRequests: [
          {
            roomId: 'room-105',
            scheduledDate: '2026-12-10T06:00:00Z',
            slot: 'morning',
            status: 'in_progress',
          },
        ],
      }),
      {
        valid: false,
        error:
          'An active cleaning request already exists for this room on the selected date',
      }
    );

    const slotFull = validateCleaningRequest({
      roomId: 'room-305',
      tenantId: 't5',
      scheduledDate: '2026-12-10',
      slot: 'morning',
      maxRoomsPerSlot: 2,
      existingRequests: [
        {
          roomId: 'room-301',
          scheduledDate: '2026-12-10',
          slot: 'morning',
          status: 'scheduled',
        },
        {
          roomId: 'room-302',
          scheduledDate: '2026-12-10',
          slot: 'MORNING',
          status: 'in_progress',
        },
        // Inactive or other slots do not block capacity
        {
          roomId: 'room-303',
          scheduledDate: '2026-12-10',
          slot: 'morning',
          status: 'completed',
        },
        {
          roomId: 'room-304',
          scheduledDate: '2026-12-10',
          slot: 'evening',
          status: 'scheduled',
        },
      ],
    });

    assert.deepEqual(slotFull, {
      valid: false,
      error: 'Selected cleaning slot has reached maximum room capacity',
    });
  });

  test('summarizeHousekeepingProgress validates targetDate and summarizes daily counts and completion rate', () => {
    assert.deepEqual(summarizeHousekeepingProgress({ totalRooms: 10 }), {
      valid: false,
      error: 'Valid target date is required',
    });
    assert.deepEqual(
      summarizeHousekeepingProgress({
        totalRooms: 10,
        targetDate: 'invalid-date',
      }),
      {
        valid: false,
        error: 'Valid target date is required',
      }
    );

    const zeroRooms = summarizeHousekeepingProgress({
      totalRooms: 0,
      targetDate: '2026-12-10',
      requests: null,
    });

    assert.deepEqual(zeroRooms, {
      valid: true,
      date: '2026-12-10',
      totalRooms: 0,
      totalRequests: 0,
      completedRoomsCount: 0,
      completionRatePercent: 0,
      byStatus: {
        scheduled: 0,
        in_progress: 0,
        completed: 0,
        cancelled: 0,
        skipped: 0,
      },
    });

    const progress = summarizeHousekeepingProgress({
      totalRooms: 7,
      targetDate: '2026-12-10T10:00:00Z',
      requests: [
        { roomId: 'r1', scheduledDate: '2026-12-10', status: 'completed' },
        // Duplicate completed request for r1 should count once toward completedRoomsCount
        { roomId: ' r1 ', scheduledDate: '2026-12-10', status: 'COMPLETED' },
        { roomId: 'r2', scheduledDate: '2026-12-10', status: 'completed' },
        { roomId: 'r3', scheduledDate: '2026-12-10', status: 'in_progress' },
        { roomId: 'r4', scheduledDate: '2026-12-10', status: 'scheduled' },
        { roomId: 'r5', scheduledDate: '2026-12-10', status: 'cancelled' },
        { roomId: 'r6', scheduledDate: '2026-12-10', status: 'skipped' },
        // Excluded off-date and malformed entries
        { roomId: 'r7', scheduledDate: '2026-12-11', status: 'completed' },
        null,
        'invalid',
      ],
    });

    assert.deepEqual(progress, {
      valid: true,
      date: '2026-12-10',
      totalRooms: 7,
      totalRequests: 7,
      completedRoomsCount: 2,
      completionRatePercent: 28.6,
      byStatus: {
        scheduled: 1,
        in_progress: 1,
        completed: 3,
        cancelled: 1,
        skipped: 1,
      },
    });

    const clampedCompleted = summarizeHousekeepingProgress({
      totalRooms: 2,
      targetDate: '2026-12-10',
      requests: [
        { roomId: 'r1', scheduledDate: '2026-12-10', status: 'completed' },
        { roomId: 'r2', scheduledDate: '2026-12-10', status: 'completed' },
        { roomId: 'r3', scheduledDate: '2026-12-10', status: 'completed' },
      ],
    });

    assert.equal(clampedCompleted.completedRoomsCount, 2);
    assert.equal(clampedCompleted.completionRatePercent, 100);
  });
});
