import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_VEHICLE_TYPES,
  VALID_PERMIT_STATUSES,
  DEFAULT_PARKING_CAPACITY,
  validateParkingPermitRequest,
  summarizeParkingOccupancy,
} from '../src/utils/parkingSlotHelper.js';

describe('parkingSlotHelper Utility', () => {
  test('exports expected vehicle type, permit status, and default capacity constants', () => {
    assert.deepEqual(VALID_VEHICLE_TYPES, ['bicycle', 'two_wheeler', 'car']);
    assert.deepEqual(VALID_PERMIT_STATUSES, ['active', 'expired', 'revoked']);
    assert.deepEqual(DEFAULT_PARKING_CAPACITY, {
      bicycle: 15,
      two_wheeler: 20,
      car: 2,
    });
  });

  test('validateParkingPermitRequest accepts valid permits, normalizes registrations, allows bicycles without plate, and ignores inactive permits', () => {
    const motorizedDefault = validateParkingPermitRequest({
      tenantId: ' tenant-101 ',
      roomNumber: ' 204-A ',
      registrationNumber: ' ap 07 ab 1234 ',
      existingPermits: [
        {
          tenantId: 'tenant-101',
          registrationNumber: 'OLD1234',
          vehicleType: 'two_wheeler',
          status: 'expired',
        },
        {
          tenantId: 'tenant-999',
          registrationNumber: 'AP07AB1234',
          vehicleType: 'two_wheeler',
          status: 'revoked',
        },
      ],
    });

    assert.deepEqual(motorizedDefault, {
      valid: true,
      errors: [],
      permit: {
        tenantId: 'tenant-101',
        roomNumber: '204-A',
        vehicleType: 'two_wheeler',
        registrationNumber: 'AP07AB1234',
        status: 'active',
      },
    });

    const bicyclePermit = validateParkingPermitRequest({
      tenantId: 'tenant-102',
      roomNumber: '105',
      vehicleType: ' BICYCLE ',
      registrationNumber: '',
    });

    assert.deepEqual(bicyclePermit, {
      valid: true,
      errors: [],
      permit: {
        tenantId: 'tenant-102',
        roomNumber: '105',
        vehicleType: 'bicycle',
        registrationNumber: '',
        status: 'active',
      },
    });
  });

  test('validateParkingPermitRequest collects descriptive errors for missing fields, invalid format, duplicates, and full capacity', () => {
    const invalidInputs = validateParkingPermitRequest({
      tenantId: '   ',
      roomNumber: '',
      vehicleType: 'truck',
      registrationNumber: 'A1!',
    });

    assert.equal(invalidInputs.valid, false);
    assert.equal(invalidInputs.permit, null);
    assert.deepEqual(invalidInputs.errors, [
      'Tenant ID is required',
      'Room number is required',
      'Invalid vehicle type',
      'Invalid vehicle registration format',
    ]);

    const missingPlate = validateParkingPermitRequest({
      tenantId: 't1',
      roomNumber: '101',
      vehicleType: 'car',
      registrationNumber: '   ',
    });

    assert.equal(missingPlate.valid, false);
    assert.equal(missingPlate.permit, null);
    assert.deepEqual(missingPlate.errors, [
      'Registration number is required for motorized vehicles',
    ]);

    const duplicateAndFull = validateParkingPermitRequest({
      tenantId: 'tenant-1',
      roomNumber: '201',
      vehicleType: 'car',
      registrationNumber: ' ts 09 xy 4321 ',
      existingPermits: [
        {
          tenantId: 'tenant-1',
          registrationNumber: 'TS09AA1111',
          vehicleType: 'two_wheeler',
          status: 'active',
        },
        {
          tenantId: 'tenant-2',
          registrationNumber: 'TS09XY4321',
          vehicleType: 'car',
          status: 'active',
        },
        {
          tenantId: 'tenant-3',
          registrationNumber: 'TS09ZZ9999',
          vehicleType: 'car',
          status: 'ACTIVE',
        },
      ],
    });

    assert.equal(duplicateAndFull.valid, false);
    assert.equal(duplicateAndFull.permit, null);
    assert.deepEqual(duplicateAndFull.errors, [
      'Tenant already has an active parking permit',
      'Vehicle registration number is already registered',
      'No parking slots available for car',
    ]);

    const customCapacityBlocked = validateParkingPermitRequest({
      tenantId: 'tenant-5',
      roomNumber: '301',
      vehicleType: 'bicycle',
      capacityByType: { bicycle: 1 },
      existingPermits: [
        { tenantId: 'tenant-4', vehicleType: 'bicycle', status: 'active' },
      ],
    });

    assert.equal(customCapacityBlocked.valid, false);
    assert.deepEqual(customCapacityBlocked.errors, [
      'No parking slots available for bicycle',
    ]);
  });

  test('summarizeParkingOccupancy computes active counts by type, custom overrides, and zero-capacity safety', () => {
    const defaultSummary = summarizeParkingOccupancy({
      permits: [
        { tenantId: 't1', vehicleType: 'bicycle', status: 'active' },
        { tenantId: 't2', vehicleType: 'BICYCLE', status: 'ACTIVE' },
        { tenantId: 't3', vehicleType: 'two_wheeler', status: 'active' },
        { tenantId: 't4', vehicleType: 'car', status: 'active' },
        // Excluded expired/revoked/malformed permits
        { tenantId: 't5', vehicleType: 'car', status: 'expired' },
        { tenantId: 't6', vehicleType: 'two_wheeler', status: 'revoked' },
        null,
        'invalid',
      ],
    });

    assert.deepEqual(defaultSummary, {
      totalCapacity: 37,
      totalOccupied: 4,
      totalAvailable: 33,
      byType: {
        bicycle: {
          capacity: 15,
          occupied: 2,
          available: 13,
          occupancyPercent: 13.3,
        },
        two_wheeler: {
          capacity: 20,
          occupied: 1,
          available: 19,
          occupancyPercent: 5,
        },
        car: {
          capacity: 2,
          occupied: 1,
          available: 1,
          occupancyPercent: 50,
        },
      },
    });

    const zeroAndCustom = summarizeParkingOccupancy({
      permits: null,
      capacityByType: { bicycle: 10, two_wheeler: 5, car: 0 },
    });

    assert.deepEqual(zeroAndCustom, {
      totalCapacity: 15,
      totalOccupied: 0,
      totalAvailable: 15,
      byType: {
        bicycle: {
          capacity: 10,
          occupied: 0,
          available: 10,
          occupancyPercent: 0,
        },
        two_wheeler: {
          capacity: 5,
          occupied: 0,
          available: 5,
          occupancyPercent: 0,
        },
        car: {
          capacity: 0,
          occupied: 0,
          available: 0,
          occupancyPercent: 0,
        },
      },
    });
  });
});
