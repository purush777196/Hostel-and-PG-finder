import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_SETTLEMENT_STATUSES,
  evaluateMoveOutNotice,
  calculateDepositSettlement,
} from '../src/utils/moveOutSettlementHelper.js';

describe('moveOutSettlementHelper Utility', () => {
  test('exports expected settlement status constants', () => {
    assert.deepEqual(VALID_SETTLEMENT_STATUSES, [
      'full_refund',
      'partial_refund',
      'settled_zero',
      'balance_due',
    ]);
  });

  test('evaluateMoveOutNotice rejects missing, invalid, and out-of-order dates', () => {
    assert.deepEqual(evaluateMoveOutNotice({}), {
      valid: false,
      error: 'Valid move-in date is required',
    });
    assert.deepEqual(evaluateMoveOutNotice({ moveInDate: 'invalid-date' }), {
      valid: false,
      error: 'Valid move-in date is required',
    });

    assert.deepEqual(evaluateMoveOutNotice({ moveInDate: '2026-06-01' }), {
      valid: false,
      error: 'Valid notice date is required',
    });
    assert.deepEqual(
      evaluateMoveOutNotice({
        moveInDate: '2026-06-01',
        noticeDate: 'bad-notice',
      }),
      {
        valid: false,
        error: 'Valid notice date is required',
      }
    );

    assert.deepEqual(
      evaluateMoveOutNotice({
        moveInDate: '2026-06-01',
        noticeDate: '2026-09-01',
      }),
      {
        valid: false,
        error: 'Valid intended move-out date is required',
      }
    );
    assert.deepEqual(
      evaluateMoveOutNotice({
        moveInDate: '2026-06-01',
        noticeDate: '2026-09-01',
        intendedMoveOutDate: 'bad-moveout',
      }),
      {
        valid: false,
        error: 'Valid intended move-out date is required',
      }
    );

    assert.deepEqual(
      evaluateMoveOutNotice({
        moveInDate: '2026-06-10',
        noticeDate: '2026-06-01',
        intendedMoveOutDate: '2026-06-05',
      }),
      {
        valid: false,
        error: 'Intended move-out date cannot be before move-in date',
      }
    );

    assert.deepEqual(
      evaluateMoveOutNotice({
        moveInDate: '2026-06-01',
        noticeDate: '2026-09-15',
        intendedMoveOutDate: '2026-09-10',
      }),
      {
        valid: false,
        error: 'Intended move-out date cannot be before notice date',
      }
    );
  });

  test('evaluateMoveOutNotice evaluates compliant, short-notice, lock-in violation, and zero-lock-in scenarios', () => {
    const compliant = evaluateMoveOutNotice({
      moveInDate: '2026-06-01T08:00:00Z',
      noticeDate: '2026-09-01T10:00:00Z',
      intendedMoveOutDate: '2026-10-01T12:00:00Z',
    });

    assert.deepEqual(compliant, {
      valid: true,
      stayDurationDays: 122,
      noticeDaysGiven: 30,
      shortfallNoticeDays: 0,
      isNoticeCompliant: true,
      isLockInViolated: false,
      lockInEndDate: '2026-09-01',
    });

    const violation = evaluateMoveOutNotice({
      moveInDate: '2026-06-01',
      noticeDate: '2026-08-10',
      intendedMoveOutDate: '2026-08-20',
      minNoticeDays: 30,
      lockInMonths: 3,
    });

    assert.deepEqual(violation, {
      valid: true,
      stayDurationDays: 80,
      noticeDaysGiven: 10,
      shortfallNoticeDays: 20,
      isNoticeCompliant: false,
      isLockInViolated: true,
      lockInEndDate: '2026-09-01',
    });

    const zeroLockIn = evaluateMoveOutNotice({
      moveInDate: '2026-06-01',
      noticeDate: '2026-06-05',
      intendedMoveOutDate: '2026-06-20',
      minNoticeDays: 15,
      lockInMonths: 0,
    });

    assert.deepEqual(zeroLockIn, {
      valid: true,
      stayDurationDays: 19,
      noticeDaysGiven: 15,
      shortfallNoticeDays: 0,
      isNoticeCompliant: true,
      isLockInViolated: false,
      lockInEndDate: '2026-06-01',
    });
  });

  test('calculateDepositSettlement sums itemized deductions and classifies all four settlement statuses', () => {
    const fullRefund = calculateDepositSettlement({
      securityDeposit: 15000,
    });

    assert.deepEqual(fullRefund, {
      securityDeposit: 15000,
      deductions: {
        unpaidRent: 0,
        utilityDues: 0,
        damageDeductions: 0,
        noticeShortfallPenalty: 0,
        cleaningFee: 0,
      },
      totalDeductions: 0,
      refundableAmount: 15000,
      additionalBalanceOwed: 0,
      settlementStatus: 'full_refund',
    });

    const partialRefund = calculateDepositSettlement({
      securityDeposit: 15000,
      unpaidRent: 2000.5,
      utilityDues: 450.25,
      damageDeductions: 1000,
      noticeShortfallPenalty: 1500,
      cleaningFee: 500.25,
    });

    assert.deepEqual(partialRefund, {
      securityDeposit: 15000,
      deductions: {
        unpaidRent: 2000.5,
        utilityDues: 450.25,
        damageDeductions: 1000,
        noticeShortfallPenalty: 1500,
        cleaningFee: 500.25,
      },
      totalDeductions: 5451,
      refundableAmount: 9549,
      additionalBalanceOwed: 0,
      settlementStatus: 'partial_refund',
    });

    const balanceDue = calculateDepositSettlement({
      securityDeposit: 5000,
      unpaidRent: 4000,
      utilityDues: 750.5,
      damageDeductions: 1200,
      cleaningFee: 500,
    });

    assert.deepEqual(balanceDue, {
      securityDeposit: 5000,
      deductions: {
        unpaidRent: 4000,
        utilityDues: 750.5,
        damageDeductions: 1200,
        noticeShortfallPenalty: 0,
        cleaningFee: 500,
      },
      totalDeductions: 6450.5,
      refundableAmount: 0,
      additionalBalanceOwed: 1450.5,
      settlementStatus: 'balance_due',
    });

    const settledZeroExact = calculateDepositSettlement({
      securityDeposit: 5000,
      unpaidRent: 4500,
      cleaningFee: 500,
    });

    assert.equal(settledZeroExact.totalDeductions, 5000);
    assert.equal(settledZeroExact.refundableAmount, 0);
    assert.equal(settledZeroExact.additionalBalanceOwed, 0);
    assert.equal(settledZeroExact.settlementStatus, 'settled_zero');
  });

  test('calculateDepositSettlement safely handles empty and negative inputs as zero', () => {
    const emptyExpected = {
      securityDeposit: 0,
      deductions: {
        unpaidRent: 0,
        utilityDues: 0,
        damageDeductions: 0,
        noticeShortfallPenalty: 0,
        cleaningFee: 0,
      },
      totalDeductions: 0,
      refundableAmount: 0,
      additionalBalanceOwed: 0,
      settlementStatus: 'settled_zero',
    };

    assert.deepEqual(calculateDepositSettlement(), emptyExpected);
    assert.deepEqual(
      calculateDepositSettlement({
        securityDeposit: -1000,
        unpaidRent: -500,
        utilityDues: -100,
        damageDeductions: -50,
        noticeShortfallPenalty: -25,
        cleaningFee: -10,
      }),
      emptyExpected
    );
  });
});
