import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateProratedRent,
  evaluateNoticePeriod,
  calculateDepositRefund,
} from '../src/utils/leaseHelper.js';

describe('leaseHelper Utility', () => {
  test('calculateProratedRent computes 2-decimal dailyRate and proratedAmount for 30- and 31-day months', () => {
    assert.deepEqual(
      calculateProratedRent({ monthlyRent: 9000, daysStayed: 10, daysInMonth: 30 }),
      {
        dailyRate: 300,
        proratedAmount: 3000,
        daysCharged: 10,
      }
    );

    assert.deepEqual(
      calculateProratedRent({ monthlyRent: 10000, daysStayed: 15, daysInMonth: 31 }),
      {
        dailyRate: 322.58,
        proratedAmount: 4838.71,
        daysCharged: 15,
      }
    );
  });

  test('calculateProratedRent clamps daysStayed, falls back on invalid daysInMonth, and handles empty/negative inputs', () => {
    assert.deepEqual(
      calculateProratedRent({ monthlyRent: 9000, daysStayed: 45, daysInMonth: 25 }),
      {
        dailyRate: 300,
        proratedAmount: 9000,
        daysCharged: 30,
      }
    );

    assert.deepEqual(calculateProratedRent(), {
      dailyRate: 0,
      proratedAmount: 0,
      daysCharged: 0,
    });

    assert.deepEqual(
      calculateProratedRent({ monthlyRent: -5000, daysStayed: -4, daysInMonth: 40 }),
      {
        dailyRate: 0,
        proratedAmount: 0,
        daysCharged: 0,
      }
    );
  });

  test('evaluateNoticePeriod returns validation error when any required date is missing or invalid', () => {
    const expectedInvalid = {
      valid: false,
      error: 'Valid move-in, notice, and move-out dates are required',
    };

    assert.deepEqual(evaluateNoticePeriod({}), expectedInvalid);
    assert.deepEqual(
      evaluateNoticePeriod({
        moveInDate: 'invalid-date',
        noticeDate: '2026-06-01',
        moveOutDate: '2026-07-01',
      }),
      expectedInvalid
    );
    assert.deepEqual(
      evaluateNoticePeriod({
        moveInDate: '2026-01-01',
        noticeDate: '2026-06-01',
      }),
      expectedInvalid
    );
  });

  test('evaluateNoticePeriod evaluates compliant stays and early-exit short-notice scenarios', () => {
    assert.deepEqual(
      evaluateNoticePeriod({
        moveInDate: '2026-01-01',
        noticeDate: '2026-06-01',
        moveOutDate: '2026-07-01',
        lockInMonths: 6,
        noticePeriodDays: 30,
      }),
      {
        valid: true,
        stayDays: 181,
        noticeGivenDays: 30,
        isLockInCleared: true,
        isNoticeSufficient: true,
        shortfallNoticeDays: 0,
      }
    );

    assert.deepEqual(
      evaluateNoticePeriod({
        moveInDate: '2026-05-01',
        noticeDate: '2026-06-15',
        moveOutDate: '2026-06-25',
        lockInMonths: 3,
        noticePeriodDays: 30,
      }),
      {
        valid: true,
        stayDays: 55,
        noticeGivenDays: 10,
        isLockInCleared: false,
        isNoticeSufficient: false,
        shortfallNoticeDays: 20,
      }
    );
  });

  test('calculateDepositRefund computes refundable amount, tenant balance due, and normalizes invalid inputs', () => {
    assert.deepEqual(
      calculateDepositRefund({
        securityDeposit: 15000,
        pendingRent: 2500.5,
        maintenanceDeduction: 1200,
        noticePenalty: 1000.25,
      }),
      {
        securityDeposit: 15000,
        totalDeductions: 4700.75,
        refundableAmount: 10299.25,
        balanceDueFromTenant: 0,
      }
    );

    assert.deepEqual(
      calculateDepositRefund({
        securityDeposit: 5000,
        pendingRent: 4500,
        maintenanceDeduction: 1500,
        noticePenalty: 1000,
      }),
      {
        securityDeposit: 5000,
        totalDeductions: 7000,
        refundableAmount: 0,
        balanceDueFromTenant: 2000,
      }
    );

    assert.deepEqual(
      calculateDepositRefund({
        securityDeposit: -1000,
        pendingRent: -500,
      }),
      {
        securityDeposit: 0,
        totalDeductions: 0,
        refundableAmount: 0,
        balanceDueFromTenant: 0,
      }
    );
  });
});
