import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_PARCEL_CARRIERS,
  VALID_PARCEL_STATUSES,
  validateParcelEntry,
  evaluateUnclaimedParcels,
  canMarkParcelPickedUp,
} from '../src/utils/parcelLogHelper.js';

describe('parcelLogHelper Utility', () => {
  test('exports expected parcel carrier and status constants', () => {
    assert.deepEqual(VALID_PARCEL_CARRIERS, [
      'amazon',
      'flipkart',
      'swiggy',
      'zomato',
      'blinkit',
      'bluedart',
      'delhivery',
      'india_post',
      'other',
    ]);
    assert.deepEqual(VALID_PARCEL_STATUSES, [
      'received',
      'notified',
      'picked_up',
      'returned',
    ]);
  });

  test('validateParcelEntry normalizes valid entries and applies default carrier and cold storage', () => {
    const withDefaults = validateParcelEntry({
      recipientId: ' user-101 ',
      roomNumber: ' 204-A ',
      trackingId: '  TRK-9988  ',
      receivedAt: '2026-12-10T09:15:00Z',
    });

    assert.deepEqual(withDefaults, {
      valid: true,
      errors: [],
      entry: {
        recipientId: 'user-101',
        roomNumber: '204-A',
        carrier: 'other',
        trackingId: 'TRK-9988',
        requiresColdStorage: false,
        status: 'received',
        receivedAt: '2026-12-10T09:15:00.000Z',
      },
    });

    const coldStorageEntry = validateParcelEntry({
      recipientId: 'user-202',
      roomNumber: '305',
      carrier: ' BLINKIT ',
      requiresColdStorage: true,
      receivedAt: new Date('2026-12-10T11:00:00Z'),
    });

    assert.deepEqual(coldStorageEntry, {
      valid: true,
      errors: [],
      entry: {
        recipientId: 'user-202',
        roomNumber: '305',
        carrier: 'blinkit',
        trackingId: '',
        requiresColdStorage: true,
        status: 'received',
        receivedAt: '2026-12-10T11:00:00.000Z',
      },
    });
  });

  test('validateParcelEntry collects descriptive errors for invalid fields', () => {
    const result = validateParcelEntry({
      recipientId: '   ',
      roomNumber: '',
      carrier: 'fedex_unknown',
      trackingId: 'T'.repeat(41),
      receivedAt: 'invalid-date',
    });

    assert.equal(result.valid, false);
    assert.equal(result.entry, null);
    assert.deepEqual(result.errors, [
      'Recipient ID is required',
      'Room number is required',
      'Invalid parcel carrier',
      'Tracking ID cannot exceed 40 characters',
      'Valid received timestamp is required',
    ]);
  });

  test('evaluateUnclaimedParcels rejects invalid now timestamps and handles non-array parcels', () => {
    assert.deepEqual(evaluateUnclaimedParcels([], {}, 'invalid-date'), {
      valid: false,
      error: 'Valid reference timestamp is required',
    });

    const emptyNonArray = evaluateUnclaimedParcels(
      null,
      {},
      new Date('2026-12-12T12:00:00Z')
    );

    assert.deepEqual(emptyNonArray, {
      valid: true,
      pendingCount: 0,
      overdueCount: 0,
      overdueParcels: [],
    });
  });

  test('evaluateUnclaimedParcels filters pending parcels and flags overdue standard and cold-storage items', () => {
    const now = new Date('2026-12-13T12:30:00Z');

    const result = evaluateUnclaimedParcels(
      [
        // 74.5 hours ago -> standard overdue (> 72)
        {
          _id: 'p1',
          recipientId: 'u1',
          roomNumber: '101',
          status: 'received',
          requiresColdStorage: false,
          receivedAt: '2026-12-10T10:00:00Z',
        },
        // 48.0 hours ago -> standard within limit (<= 72)
        {
          id: 'p2',
          recipientId: 'u2',
          roomNumber: '102',
          status: 'notified',
          requiresColdStorage: false,
          receivedAt: '2026-12-11T12:30:00Z',
        },
        // 6.5 hours ago -> cold storage overdue (> 6)
        {
          id: 'p3',
          recipientId: 'u3',
          roomNumber: '203',
          status: ' NOTIFIED ',
          requiresColdStorage: true,
          receivedAt: '2026-12-13T06:00:00Z',
        },
        // 4.0 hours ago -> cold storage within limit (<= 6)
        {
          id: 'p4',
          recipientId: 'u4',
          roomNumber: '204',
          status: 'received',
          requiresColdStorage: true,
          receivedAt: '2026-12-13T08:30:00Z',
        },
        // Excluded statuses / malformed entries
        {
          id: 'p5',
          recipientId: 'u5',
          roomNumber: '301',
          status: 'picked_up',
          receivedAt: '2026-12-01T10:00:00Z',
        },
        {
          id: 'p6',
          recipientId: 'u6',
          roomNumber: '302',
          status: 'returned',
          receivedAt: '2026-12-01T10:00:00Z',
        },
        {
          id: 'p7',
          recipientId: 'u7',
          roomNumber: '303',
          status: 'received',
          receivedAt: 'bad-timestamp',
        },
        null,
        ['invalid'],
      ],
      undefined,
      now
    );

    assert.deepEqual(result, {
      valid: true,
      pendingCount: 4,
      overdueCount: 2,
      overdueParcels: [
        {
          id: 'p1',
          recipientId: 'u1',
          roomNumber: '101',
          requiresColdStorage: false,
          hoursHeld: 74.5,
          limitHours: 72,
        },
        {
          id: 'p3',
          recipientId: 'u3',
          roomNumber: '203',
          requiresColdStorage: true,
          hoursHeld: 6.5,
          limitHours: 6,
        },
      ],
    });
  });

  test('canMarkParcelPickedUp authorizes matching claimant on received/notified parcels and rejects others', () => {
    assert.deepEqual(
      canMarkParcelPickedUp({
        status: ' RECEIVED ',
        recipientId: ' user-1 ',
        claimedById: 'user-1',
      }),
      { allowed: true, nextStatus: 'picked_up' }
    );

    assert.deepEqual(
      canMarkParcelPickedUp({
        status: 'Notified',
        recipientId: 'user-2',
        claimedById: ' user-2 ',
      }),
      { allowed: true, nextStatus: 'picked_up' }
    );

    for (const badStatus of ['picked_up', 'returned', 'archived', '']) {
      assert.deepEqual(
        canMarkParcelPickedUp({
          status: badStatus,
          recipientId: 'user-1',
          claimedById: 'user-1',
        }),
        { allowed: false, reason: 'Parcel is not available for pickup' }
      );
    }

    assert.deepEqual(
      canMarkParcelPickedUp({
        status: 'received',
        recipientId: 'user-1',
        claimedById: 'user-999',
      }),
      { allowed: false, reason: 'Claimant does not match parcel recipient' }
    );

    assert.deepEqual(
      canMarkParcelPickedUp({
        status: 'notified',
        recipientId: '',
        claimedById: 'user-1',
      }),
      { allowed: false, reason: 'Claimant does not match parcel recipient' }
    );

    assert.deepEqual(
      canMarkParcelPickedUp({
        status: 'notified',
        recipientId: 'user-1',
        claimedById: '   ',
      }),
      { allowed: false, reason: 'Claimant does not match parcel recipient' }
    );
  });
});
