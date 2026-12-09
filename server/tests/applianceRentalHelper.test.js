import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_APPLIANCE_TYPES,
  VALID_RENTAL_STATUSES,
  DEFAULT_APPLIANCE_RATES,
  validateApplianceRental,
  calculateApplianceRentalSummary,
} from '../src/utils/applianceRentalHelper.js';

describe('applianceRentalHelper Utility', () => {
  test('exports expected appliance types, rental statuses, and default rate constants', () => {
    assert.deepEqual(VALID_APPLIANCE_TYPES, [
      'air_cooler',
      'mini_fridge',
      'study_desk',
      'ergonomic_chair',
      'mattress',
      'heater',
    ]);
    assert.deepEqual(VALID_RENTAL_STATUSES, ['active', 'returned', 'damaged']);
    assert.deepEqual(DEFAULT_APPLIANCE_RATES, {
      air_cooler: { monthlyFee: 600, deposit: 1000 },
      mini_fridge: { monthlyFee: 800, deposit: 1500 },
      study_desk: { monthlyFee: 300, deposit: 500 },
      ergonomic_chair: { monthlyFee: 250, deposit: 500 },
      mattress: { monthlyFee: 200, deposit: 400 },
      heater: { monthlyFee: 350, deposit: 600 },
    });
  });

  test('validateApplianceRental normalizes valid requests, defaults serialNumber, and ignores inactive rentals', () => {
    const withSerial = validateApplianceRental({
      tenantId: ' tenant-101 ',
      roomNumber: ' 204-A ',
      applianceType: ' MINI_FRIDGE ',
      serialNumber: ' mf 2026 09 ',
      existingRentals: [
        {
          tenantId: 'tenant-101',
          applianceType: 'mini_fridge',
          serialNumber: 'OLD-123',
          status: 'returned',
        },
        {
          tenantId: 'tenant-999',
          applianceType: 'mini_fridge',
          serialNumber: 'MF202609',
          status: 'damaged',
        },
      ],
      availableStockByType: { mini_fridge: 1 },
    });

    assert.deepEqual(withSerial, {
      valid: true,
      errors: [],
      rental: {
        tenantId: 'tenant-101',
        roomNumber: '204-A',
        applianceType: 'mini_fridge',
        serialNumber: 'MF202609',
        status: 'active',
      },
    });

    const withoutSerial = validateApplianceRental({
      tenantId: 'tenant-102',
      roomNumber: '105',
      applianceType: 'Mattress',
    });

    assert.deepEqual(withoutSerial, {
      valid: true,
      errors: [],
      rental: {
        tenantId: 'tenant-102',
        roomNumber: '105',
        applianceType: 'mattress',
        serialNumber: '',
        status: 'active',
      },
    });
  });

  test('validateApplianceRental collects descriptive errors for invalid fields, duplicates, and out-of-stock types', () => {
    const invalidFields = validateApplianceRental({
      tenantId: '   ',
      roomNumber: '',
      applianceType: 'microwave',
      serialNumber: 'AB!',
    });

    assert.equal(invalidFields.valid, false);
    assert.equal(invalidFields.rental, null);
    assert.deepEqual(invalidFields.errors, [
      'Tenant ID is required',
      'Room number is required',
      'Invalid appliance type',
      'Invalid appliance serial number format',
    ]);

    const duplicateAndOutOfStock = validateApplianceRental({
      tenantId: 'tenant-1',
      roomNumber: '301',
      applianceType: 'air_cooler',
      serialNumber: ' ac 101 ',
      availableStockByType: { air_cooler: 2 },
      existingRentals: [
        {
          tenantId: 'tenant-1',
          applianceType: 'AIR_COOLER',
          serialNumber: 'AC-999',
          status: 'active',
        },
        {
          tenantId: 'tenant-2',
          applianceType: 'air_cooler',
          serialNumber: 'AC101',
          status: 'ACTIVE',
        },
      ],
    });

    assert.equal(duplicateAndOutOfStock.valid, false);
    assert.equal(duplicateAndOutOfStock.rental, null);
    assert.deepEqual(duplicateAndOutOfStock.errors, [
      'Tenant already has an active rental for air_cooler',
      'Appliance serial number is already assigned',
      'No stock available for air_cooler',
    ]);
  });

  test('calculateApplianceRentalSummary handles empty/non-array inputs and aggregates active rentals with overrides', () => {
    assert.deepEqual(calculateApplianceRentalSummary({ rentals: null }), {
      activeCount: 0,
      totalMonthlyFee: 0,
      totalDepositHeld: 0,
      itemizedRentals: [],
    });

    const summary = calculateApplianceRentalSummary({
      rateOverrides: {
        study_desk: { monthlyFee: 325.5, deposit: 600 },
      },
      rentals: [
        // Default rate for mini_fridge (800 / 1500)
        {
          tenantId: ' t1 ',
          roomNumber: ' 101 ',
          applianceType: 'MINI_FRIDGE',
          serialNumber: ' mf 01 ',
          status: 'active',
        },
        // Category override for study_desk (325.50 / 600)
        {
          tenantId: 't1',
          roomNumber: '101',
          applianceType: 'study_desk',
          status: 'ACTIVE',
        },
        // Per-item override + negative clamping
        {
          tenantId: 't2',
          roomNumber: '202',
          applianceType: 'heater',
          monthlyFee: 399.75,
          deposit: -100,
          status: 'active',
        },
        // Ignored entries: returned, damaged, invalid type, malformed
        {
          tenantId: 't3',
          roomNumber: '301',
          applianceType: 'air_cooler',
          status: 'returned',
        },
        {
          tenantId: 't4',
          roomNumber: '302',
          applianceType: 'mattress',
          status: 'damaged',
        },
        {
          tenantId: 't5',
          roomNumber: '303',
          applianceType: 'toaster',
          status: 'active',
        },
        null,
        'invalid',
      ],
    });

    assert.deepEqual(summary, {
      activeCount: 3,
      totalMonthlyFee: 1525.25,
      totalDepositHeld: 2100,
      itemizedRentals: [
        {
          tenantId: 't1',
          roomNumber: '101',
          applianceType: 'mini_fridge',
          serialNumber: 'MF01',
          monthlyFee: 800,
          deposit: 1500,
        },
        {
          tenantId: 't1',
          roomNumber: '101',
          applianceType: 'study_desk',
          serialNumber: '',
          monthlyFee: 325.5,
          deposit: 600,
        },
        {
          tenantId: 't2',
          roomNumber: '202',
          applianceType: 'heater',
          serialNumber: '',
          monthlyFee: 399.75,
          deposit: 0,
        },
      ],
    });
  });
});
