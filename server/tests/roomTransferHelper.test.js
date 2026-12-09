import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateRoomTransferRequest,
  calculateTransferRentAdjustment,
  calculateTransferDepositAdjustment,
} from '../src/utils/roomTransferHelper.js';

describe('roomTransferHelper Utility', () => {
  test('validateRoomTransferRequest accepts valid transfers and allows dues override when permitted', () => {
    const cleanTransfer = validateRoomTransferRequest({
      tenantId: ' tenant-101 ',
      currentRoomId: ' room-201 ',
      targetRoomId: ' room-305 ',
      targetAvailableBeds: 2,
      pendingDues: 0,
    });

    assert.deepEqual(cleanTransfer, {
      valid: true,
      errors: [],
      request: {
        tenantId: 'tenant-101',
        currentRoomId: 'room-201',
        targetRoomId: 'room-305',
        status: 'pending',
      },
    });

    const overrideDues = validateRoomTransferRequest({
      tenantId: 'tenant-102',
      currentRoomId: 'room-101',
      targetRoomId: 'room-102',
      targetAvailableBeds: 1,
      pendingDues: 1500,
      allowTransferWithDues: true,
    });

    assert.deepEqual(overrideDues, {
      valid: true,
      errors: [],
      request: {
        tenantId: 'tenant-102',
        currentRoomId: 'room-101',
        targetRoomId: 'room-102',
        status: 'pending',
      },
    });
  });

  test('validateRoomTransferRequest collects descriptive errors for missing IDs, same room, no beds, and unpaid dues', () => {
    const missingFields = validateRoomTransferRequest({
      tenantId: '   ',
      currentRoomId: '',
      targetRoomId: null,
      targetAvailableBeds: 0,
      pendingDues: 500,
      allowTransferWithDues: false,
    });

    assert.equal(missingFields.valid, false);
    assert.equal(missingFields.request, null);
    assert.deepEqual(missingFields.errors, [
      'Tenant ID is required',
      'Current room ID is required',
      'Target room ID is required',
      'Target room has no available beds',
      'Clear pending dues before requesting a room transfer',
    ]);

    const sameRoom = validateRoomTransferRequest({
      tenantId: 't1',
      currentRoomId: ' room-101 ',
      targetRoomId: 'room-101',
      targetAvailableBeds: 1,
      pendingDues: 0,
    });

    assert.equal(sameRoom.valid, false);
    assert.equal(sameRoom.request, null);
    assert.deepEqual(sameRoom.errors, [
      'Target room must be different from current room',
    ]);
  });

  test('calculateTransferRentAdjustment classifies upgrade_charge, downgrade_credit, and no_change', () => {
    const upgrade = calculateTransferRentAdjustment({
      currentMonthlyRent: 6000,
      targetMonthlyRent: 9000,
      remainingDays: 10,
      daysInMonth: 30,
    });

    assert.deepEqual(upgrade, {
      daysCharged: 10,
      monthlyDifference: 3000,
      adjustmentAmount: 1000,
      absoluteAmount: 1000,
      adjustmentType: 'upgrade_charge',
    });

    const downgrade = calculateTransferRentAdjustment({
      currentMonthlyRent: 10000,
      targetMonthlyRent: 7000,
      remainingDays: 15,
      daysInMonth: 30,
    });

    assert.deepEqual(downgrade, {
      daysCharged: 15,
      monthlyDifference: -3000,
      adjustmentAmount: -1500,
      absoluteAmount: 1500,
      adjustmentType: 'downgrade_credit',
    });

    const equalRents = calculateTransferRentAdjustment({
      currentMonthlyRent: 8000,
      targetMonthlyRent: 8000,
      remainingDays: 12,
      daysInMonth: 30,
    });

    assert.deepEqual(equalRents, {
      daysCharged: 12,
      monthlyDifference: 0,
      adjustmentAmount: 0,
      absoluteAmount: 0,
      adjustmentType: 'no_change',
    });

    const zeroDays = calculateTransferRentAdjustment({
      currentMonthlyRent: 6000,
      targetMonthlyRent: 9000,
      remainingDays: 0,
      daysInMonth: 31,
    });

    assert.deepEqual(zeroDays, {
      daysCharged: 0,
      monthlyDifference: 3000,
      adjustmentAmount: 0,
      absoluteAmount: 0,
      adjustmentType: 'no_change',
    });
  });

  test('calculateTransferRentAdjustment clamps remainingDays, validates daysInMonth, and normalizes negatives', () => {
    const clampedDaysAndFallback = calculateTransferRentAdjustment({
      currentMonthlyRent: 6000,
      targetMonthlyRent: 9000,
      remainingDays: 45,
      daysInMonth: 25,
    });

    assert.deepEqual(clampedDaysAndFallback, {
      daysCharged: 30,
      monthlyDifference: 3000,
      adjustmentAmount: 3000,
      absoluteAmount: 3000,
      adjustmentType: 'upgrade_charge',
    });

    const custom31DayMonth = calculateTransferRentAdjustment({
      currentMonthlyRent: -500,
      targetMonthlyRent: 6200,
      remainingDays: 10,
      daysInMonth: 31,
    });

    assert.deepEqual(custom31DayMonth, {
      daysCharged: 10,
      monthlyDifference: 6200,
      adjustmentAmount: 2000,
      absoluteAmount: 2000,
      adjustmentType: 'upgrade_charge',
    });
  });

  test('calculateTransferDepositAdjustment computes deposit deltas, refunds, and clamps negative inputs', () => {
    assert.deepEqual(
      calculateTransferDepositAdjustment({
        currentDeposit: 10000,
        targetDeposit: 15000,
      }),
      {
        currentDeposit: 10000,
        targetDeposit: 15000,
        depositDelta: 5000,
        additionalDepositRequired: 5000,
        depositRefundDue: 0,
      }
    );

    assert.deepEqual(
      calculateTransferDepositAdjustment({
        currentDeposit: 15000,
        targetDeposit: 10000,
      }),
      {
        currentDeposit: 15000,
        targetDeposit: 10000,
        depositDelta: -5000,
        additionalDepositRequired: 0,
        depositRefundDue: 5000,
      }
    );

    assert.deepEqual(
      calculateTransferDepositAdjustment({
        currentDeposit: 12000,
        targetDeposit: 12000,
      }),
      {
        currentDeposit: 12000,
        targetDeposit: 12000,
        depositDelta: 0,
        additionalDepositRequired: 0,
        depositRefundDue: 0,
      }
    );

    assert.deepEqual(
      calculateTransferDepositAdjustment({
        currentDeposit: -2000,
        targetDeposit: -500,
      }),
      {
        currentDeposit: 0,
        targetDeposit: 0,
        depositDelta: 0,
        additionalDepositRequired: 0,
        depositRefundDue: 0,
      }
    );
  });
});
