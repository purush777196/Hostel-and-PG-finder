import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_INVOICE_STATUSES,
  calculateLateFee,
  buildMonthlyInvoiceSummary,
} from '../src/utils/rentInvoiceHelper.js';

describe('rentInvoiceHelper Utility', () => {
  test('calculateLateFee validates dueDate and paymentDate inputs', () => {
    assert.deepEqual(calculateLateFee({}), {
      valid: false,
      error: 'Valid due date is required',
    });

    assert.deepEqual(calculateLateFee({ dueDate: 'invalid-date' }), {
      valid: false,
      error: 'Valid due date is required',
    });

    assert.deepEqual(
      calculateLateFee({ dueDate: '2026-12-01', paymentDate: 'not-a-date' }),
      {
        valid: false,
        error: 'Valid payment date is required',
      }
    );
  });

  test('calculateLateFee returns zero fees for on-time and within-grace-period payments', () => {
    assert.deepEqual(
      calculateLateFee({
        dueDate: '2026-12-05',
        paymentDate: '2026-12-03',
        gracePeriodDays: 5,
      }),
      {
        valid: true,
        daysPastDue: 0,
        chargeableLateDays: 0,
        lateFeeAmount: 0,
      }
    );

    assert.deepEqual(
      calculateLateFee({
        dueDate: '2026-12-01',
        paymentDate: '2026-12-06',
        gracePeriodDays: 5,
        dailyLateFee: 50,
      }),
      {
        valid: true,
        daysPastDue: 5,
        chargeableLateDays: 0,
        lateFeeAmount: 0,
      }
    );
  });

  test('calculateLateFee computes exact fees past grace period and respects maxLateFee cap or null', () => {
    assert.deepEqual(
      calculateLateFee({
        dueDate: '2026-12-01',
        paymentDate: '2026-12-10',
        gracePeriodDays: 5,
        dailyLateFee: 45.25,
        maxLateFee: 1000,
      }),
      {
        valid: true,
        daysPastDue: 9,
        chargeableLateDays: 4,
        lateFeeAmount: 181,
      }
    );

    assert.deepEqual(
      calculateLateFee({
        dueDate: '2026-11-01',
        paymentDate: '2026-12-05',
        gracePeriodDays: 5,
        dailyLateFee: 50,
        maxLateFee: 1000,
      }),
      {
        valid: true,
        daysPastDue: 34,
        chargeableLateDays: 29,
        lateFeeAmount: 1000,
      }
    );

    assert.deepEqual(
      calculateLateFee({
        dueDate: '2026-11-01',
        paymentDate: '2026-12-05',
        gracePeriodDays: 5,
        dailyLateFee: 50,
        maxLateFee: null,
      }),
      {
        valid: true,
        daysPastDue: 34,
        chargeableLateDays: 29,
        lateFeeAmount: 1450,
      }
    );
  });

  test('buildMonthlyInvoiceSummary calculates totals, clamps netPayable, and sets all four statuses', () => {
    assert.deepEqual(VALID_INVOICE_STATUSES, [
      'pending',
      'paid',
      'overdue',
      'partially_paid',
    ]);

    const partial = buildMonthlyInvoiceSummary({
      baseRent: 9000,
      foodCharges: 2000,
      electricityCharges: 500.5,
      lateFee: 100,
      discount: 600.5,
      amountPaid: 5000,
    });
    assert.deepEqual(partial, {
      subtotal: 11600.5,
      discount: 600.5,
      netPayable: 11000,
      amountPaid: 5000,
      balanceDue: 6000,
      status: 'partially_paid',
    });

    const paid = buildMonthlyInvoiceSummary({
      baseRent: 8000,
      discount: 10000, // netPayable clamped to 0
      amountPaid: 0,
    });
    assert.deepEqual(paid, {
      subtotal: 8000,
      discount: 10000,
      netPayable: 0,
      amountPaid: 0,
      balanceDue: 0,
      status: 'paid',
    });

    const overdue = buildMonthlyInvoiceSummary({
      baseRent: 8500,
      amountPaid: 0,
      isOverdue: true,
    });
    assert.equal(overdue.balanceDue, 8500);
    assert.equal(overdue.status, 'overdue');

    const pending = buildMonthlyInvoiceSummary({
      baseRent: 8500,
      amountPaid: 0,
      isOverdue: false,
    });
    assert.equal(pending.balanceDue, 8500);
    assert.equal(pending.status, 'pending');
  });

  test('buildMonthlyInvoiceSummary handles empty and negative inputs safely', () => {
    assert.deepEqual(buildMonthlyInvoiceSummary(), {
      subtotal: 0,
      discount: 0,
      netPayable: 0,
      amountPaid: 0,
      balanceDue: 0,
      status: 'paid',
    });

    assert.deepEqual(
      buildMonthlyInvoiceSummary({
        baseRent: -9000,
        foodCharges: -500,
        electricityCharges: 400,
        lateFee: -100,
        discount: -200,
        amountPaid: -300,
      }),
      {
        subtotal: 400,
        discount: 0,
        netPayable: 400,
        amountPaid: 0,
        balanceDue: 400,
        status: 'pending',
      }
    );
  });
});
