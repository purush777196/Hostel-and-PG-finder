import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_LAUNDRY_SLOTS,
  toUtcDayKey,
  validateLaundryBooking,
  summarizeMachineAvailability,
} from '../src/utils/laundrySlotHelper.js';

describe('laundrySlotHelper Utility', () => {
  test('exports expected laundry slot constants and formats UTC day keys', () => {
    assert.deepEqual(VALID_LAUNDRY_SLOTS, [
      'morning',
      'afternoon',
      'evening',
      'night',
    ]);

    assert.equal(toUtcDayKey('2026-12-10T23:45:00Z'), '2026-12-10');
    assert.equal(toUtcDayKey(new Date('2026-12-14T00:15:00Z')), '2026-12-14');
    assert.equal(toUtcDayKey('invalid-date'), null);
    assert.equal(toUtcDayKey(null), null);
    assert.equal(toUtcDayKey(undefined), null);
  });

  test('validateLaundryBooking validates required fields, formats booking output, and detects conflicts', () => {
    assert.deepEqual(
      validateLaundryBooking({
        tenantId: '   ',
        machineId: 'M1',
        bookingDate: '2026-12-10',
        slot: 'morning',
      }),
      { valid: false, error: 'Tenant ID is required' }
    );

    assert.deepEqual(
      validateLaundryBooking({
        tenantId: 't1',
        machineId: '',
        bookingDate: '2026-12-10',
        slot: 'morning',
      }),
      { valid: false, error: 'Machine ID is required' }
    );

    assert.deepEqual(
      validateLaundryBooking({
        tenantId: 't1',
        machineId: 'M1',
        bookingDate: 'invalid-date',
        slot: 'morning',
      }),
      { valid: false, error: 'Valid booking date is required' }
    );

    assert.deepEqual(
      validateLaundryBooking({
        tenantId: 't1',
        machineId: 'M1',
        bookingDate: '2026-12-10',
        slot: 'midnight',
      }),
      { valid: false, error: 'Invalid laundry slot' }
    );

    const allowed = validateLaundryBooking({
      tenantId: ' tenant-1 ',
      machineId: ' W-101 ',
      bookingDate: '2026-12-10T11:00:00Z',
      slot: ' MORNING ',
      existingBookings: [
        {
          tenantId: 'tenant-2',
          machineId: 'W-101',
          bookingDate: '2026-12-10',
          slot: 'morning',
          status: 'cancelled',
        },
        {
          tenantId: 'tenant-2',
          machineId: 'W-101',
          bookingDate: '2026-12-10',
          slot: 'evening',
          status: 'booked',
        },
        {
          tenantId: 'tenant-2',
          machineId: 'W-102',
          bookingDate: '2026-12-10',
          slot: 'morning',
          status: 'booked',
        },
      ],
    });

    assert.deepEqual(allowed, {
      valid: true,
      booking: {
        tenantId: 'tenant-1',
        machineId: 'W-101',
        date: '2026-12-10',
        slot: 'morning',
        status: 'booked',
      },
    });

    const conflict = validateLaundryBooking({
      tenantId: 'tenant-1',
      machineId: 'W-101',
      bookingDate: '2026-12-10T18:00:00Z',
      slot: 'morning',
      existingBookings: [
        {
          tenantId: 'tenant-2',
          machineId: 'W-101',
          bookingDate: '2026-12-10T05:00:00Z',
          slot: 'MORNING',
          status: 'booked',
        },
      ],
    });

    assert.deepEqual(conflict, {
      valid: false,
      error: 'Selected machine is already booked for this slot',
    });
  });

  test('validateLaundryBooking enforces Monday-to-Sunday UTC weeklyLimit and resets next Monday', () => {
    // UTC week: Monday 2026-12-07 through Sunday 2026-12-13
    const existingBookings = [
      {
        tenantId: 'tenant-1',
        machineId: 'W-1',
        bookingDate: '2026-12-07T09:00:00Z',
        slot: 'morning',
        status: 'booked',
      },
      {
        tenantId: 'tenant-1',
        machineId: 'W-2',
        bookingDate: '2026-12-13T15:00:00Z',
        slot: 'afternoon',
        status: 'booked',
      },
      {
        tenantId: 'tenant-1',
        machineId: 'W-3',
        bookingDate: '2026-12-09T10:00:00Z',
        slot: 'evening',
        status: 'cancelled',
      },
    ];

    const blockedSameWeek = validateLaundryBooking({
      tenantId: 'tenant-1',
      machineId: 'W-4',
      bookingDate: '2026-12-13',
      slot: 'night',
      existingBookings,
      weeklyLimit: 2,
    });

    assert.deepEqual(blockedSameWeek, {
      valid: false,
      error: 'Weekly laundry slot limit reached',
    });

    // Next Monday 2026-12-14 starts a fresh UTC week
    const allowedNextMonday = validateLaundryBooking({
      tenantId: 'tenant-1',
      machineId: 'W-4',
      bookingDate: '2026-12-14',
      slot: 'morning',
      existingBookings,
      weeklyLimit: 2,
    });

    assert.equal(allowedNextMonday.valid, true);
    assert.equal(allowedNextMonday.booking.date, '2026-12-14');
  });

  test('summarizeMachineAvailability validates targetDate, deduplicates machines, and summarizes all slots', () => {
    assert.deepEqual(summarizeMachineAvailability({ machineIds: ['W-1'] }), {
      valid: false,
      error: 'Valid target date is required',
    });
    assert.deepEqual(
      summarizeMachineAvailability({
        machineIds: ['W-1'],
        targetDate: 'invalid-date',
      }),
      {
        valid: false,
        error: 'Valid target date is required',
      }
    );

    const summary = summarizeMachineAvailability({
      machineIds: [' W-1 ', 'W-2', 'W-1', '   ', null, 'W-3'],
      targetDate: '2026-12-10T10:00:00Z',
      existingBookings: [
        {
          machineId: 'W-1',
          bookingDate: '2026-12-10',
          slot: 'morning',
          status: 'booked',
        },
        {
          machineId: 'W-2',
          bookingDate: '2026-12-10',
          slot: 'morning',
          status: 'cancelled',
        },
        {
          machineId: 'W-3',
          bookingDate: '2026-12-11',
          slot: 'morning',
          status: 'booked',
        },
        {
          machineId: 'W-2',
          bookingDate: '2026-12-10',
          slot: 'EVENING',
          status: 'booked',
        },
        {
          machineId: 'W-3',
          bookingDate: '2026-12-10',
          slot: 'evening',
          status: 'booked',
        },
      ],
    });

    assert.deepEqual(summary, {
      valid: true,
      date: '2026-12-10',
      slots: {
        morning: {
          totalMachines: 3,
          bookedCount: 1,
          availableMachineIds: ['W-2', 'W-3'],
        },
        afternoon: {
          totalMachines: 3,
          bookedCount: 0,
          availableMachineIds: ['W-1', 'W-2', 'W-3'],
        },
        evening: {
          totalMachines: 3,
          bookedCount: 2,
          availableMachineIds: ['W-1'],
        },
        night: {
          totalMachines: 3,
          bookedCount: 0,
          availableMachineIds: ['W-1', 'W-2', 'W-3'],
        },
      },
    });
  });
});
