import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_DEVICE_TYPES,
  VALID_ACCESS_STATUSES,
  VALID_TOPUP_PACKS,
  normalizeMacAddress,
  validateWifiDeviceRegistration,
  calculateWifiUsageSummary,
} from '../src/utils/wifiAccessHelper.js';

describe('wifiAccessHelper Utility', () => {
  test('exports expected device type, access status, and top-up pack constants', () => {
    assert.deepEqual(VALID_DEVICE_TYPES, [
      'laptop',
      'smartphone',
      'tablet',
      'other',
    ]);
    assert.deepEqual(VALID_ACCESS_STATUSES, ['active', 'suspended', 'revoked']);
    assert.deepEqual(VALID_TOPUP_PACKS, {
      boost_25gb: { dataGb: 25, price: 150 },
      boost_50gb: { dataGb: 50, price: 250 },
      boost_100gb: { dataGb: 100, price: 450 },
    });
  });

  test('normalizeMacAddress canonicalizes valid formats and rejects malformed or non-hex inputs', () => {
    assert.equal(normalizeMacAddress('aa-bb-cc-dd-ee-ff'), 'AA:BB:CC:DD:EE:FF');
    assert.equal(normalizeMacAddress('aa:bb:cc:dd:ee:ff'), 'AA:BB:CC:DD:EE:FF');
    assert.equal(normalizeMacAddress('  aabbccddeeff  '), 'AA:BB:CC:DD:EE:FF');
    assert.equal(normalizeMacAddress('aabb-ccdd-eeff'), 'AA:BB:CC:DD:EE:FF');

    assert.equal(normalizeMacAddress('aabb.ccdd.eeff'), null);
    assert.equal(normalizeMacAddress('12:34:56'), null);
    assert.equal(normalizeMacAddress('GG:HH:II:JJ:KK:LL'), null);
    assert.equal(normalizeMacAddress(''), null);
    assert.equal(normalizeMacAddress(null), null);
    assert.equal(normalizeMacAddress(undefined), null);
  });

  test('validateWifiDeviceRegistration accepts valid devices, defaults deviceType, and ignores inactive devices', () => {
    const withDefaultType = validateWifiDeviceRegistration({
      tenantId: ' tenant-101 ',
      roomNumber: ' 204-A ',
      macAddress: 'aa-bb-cc-dd-ee-ff',
      existingDevices: [
        {
          tenantId: 'tenant-101',
          macAddress: '11:22:33:44:55:66',
          status: 'suspended',
        },
        {
          tenantId: 'tenant-101',
          macAddress: 'AA:BB:CC:DD:EE:FF',
          status: 'revoked',
        },
      ],
      maxDevicesPerTenant: 2,
    });

    assert.deepEqual(withDefaultType, {
      valid: true,
      errors: [],
      device: {
        tenantId: 'tenant-101',
        roomNumber: '204-A',
        macAddress: 'AA:BB:CC:DD:EE:FF',
        deviceType: 'smartphone',
        status: 'active',
      },
    });

    const laptop = validateWifiDeviceRegistration({
      tenantId: 'tenant-102',
      roomNumber: '305',
      macAddress: '001122334455',
      deviceType: ' LAPTOP ',
    });

    assert.deepEqual(laptop, {
      valid: true,
      errors: [],
      device: {
        tenantId: 'tenant-102',
        roomNumber: '305',
        macAddress: '00:11:22:33:44:55',
        deviceType: 'laptop',
        status: 'active',
      },
    });
  });

  test('validateWifiDeviceRegistration collects descriptive errors for invalid inputs, duplicate MACs, and device caps', () => {
    const invalidInputs = validateWifiDeviceRegistration({
      tenantId: '   ',
      roomNumber: '',
      deviceType: 'smart_tv',
      macAddress: 'not-a-mac',
    });

    assert.equal(invalidInputs.valid, false);
    assert.equal(invalidInputs.device, null);
    assert.deepEqual(invalidInputs.errors, [
      'Tenant ID is required',
      'Room number is required',
      'Invalid device type',
      'Valid MAC address is required',
    ]);

    const duplicateAndLimit = validateWifiDeviceRegistration({
      tenantId: 'tenant-1',
      roomNumber: '101',
      deviceType: 'tablet',
      macAddress: ' aa:bb:cc:dd:ee:01 ',
      maxDevicesPerTenant: 2,
      existingDevices: [
        {
          tenantId: 'tenant-1',
          macAddress: 'AA-BB-CC-DD-EE-01',
          status: 'active',
        },
        {
          tenantId: 'tenant-1',
          macAddress: 'AA:BB:CC:DD:EE:02',
          status: 'ACTIVE',
        },
      ],
    });

    assert.equal(duplicateAndLimit.valid, false);
    assert.equal(duplicateAndLimit.device, null);
    assert.deepEqual(duplicateAndLimit.errors, [
      'MAC address is already registered',
      'Maximum allowed Wi-Fi devices reached',
    ]);
  });

  test('calculateWifiUsageSummary aggregates active packs, tracks overage and throttling, and clamps negatives', () => {
    const underQuota = calculateWifiUsageSummary({
      baseQuotaGb: 100,
      topupPacks: [
        'boost_25gb',
        { packId: ' BOOST_50GB ', status: 'active' },
        { id: 'boost_100gb', status: 'expired' },
        'unknown_pack',
        { id: 'boost_25gb', status: 'revoked' },
        null,
      ],
      usedGb: 122.5,
    });

    assert.deepEqual(underQuota, {
      baseQuotaGb: 100,
      topupDataGb: 75,
      topupCost: 400,
      validPackCount: 2,
      totalAllocatedGb: 175,
      usedGb: 122.5,
      remainingGb: 52.5,
      overageGb: 0,
      usagePercent: 70,
      isThrottled: false,
    });

    const overQuota = calculateWifiUsageSummary({
      baseQuotaGb: 50,
      topupPacks: [{ id: 'boost_25gb', status: 'active' }],
      usedGb: 90.25,
    });

    assert.deepEqual(overQuota, {
      baseQuotaGb: 50,
      topupDataGb: 25,
      topupCost: 150,
      validPackCount: 1,
      totalAllocatedGb: 75,
      usedGb: 90.25,
      remainingGb: 0,
      overageGb: 15.25,
      usagePercent: 100,
      isThrottled: true,
    });

    const exactBoundary = calculateWifiUsageSummary({
      baseQuotaGb: 100,
      topupPacks: null,
      usedGb: 100,
    });

    assert.equal(exactBoundary.usagePercent, 100);
    assert.equal(exactBoundary.remainingGb, 0);
    assert.equal(exactBoundary.overageGb, 0);
    assert.equal(exactBoundary.isThrottled, true);

    const zeroAndNegativeClamped = calculateWifiUsageSummary({
      baseQuotaGb: -20,
      topupPacks: [],
      usedGb: -10,
    });

    assert.deepEqual(zeroAndNegativeClamped, {
      baseQuotaGb: 0,
      topupDataGb: 0,
      topupCost: 0,
      validPackCount: 0,
      totalAllocatedGb: 0,
      usedGb: 0,
      remainingGb: 0,
      overageGb: 0,
      usagePercent: 0,
      isThrottled: true,
    });
  });
});
