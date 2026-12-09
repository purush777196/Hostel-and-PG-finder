import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_BLOOD_GROUPS,
  VALID_SOS_CATEGORIES,
  VALID_SOS_STATUSES,
  validateEmergencyContact,
  classifySosAlert,
  summarizeActiveSosAlerts,
} from '../src/utils/emergencySosHelper.js';

describe('emergencySosHelper Utility', () => {
  test('exports expected blood group, SOS category, and status constants', () => {
    assert.deepEqual(VALID_BLOOD_GROUPS, [
      'A+',
      'A-',
      'B+',
      'B-',
      'AB+',
      'AB-',
      'O+',
      'O-',
      'unknown',
    ]);
    assert.deepEqual(VALID_SOS_CATEGORIES, [
      'medical',
      'security',
      'fire',
      'power_hazard',
      'other',
    ]);
    assert.deepEqual(VALID_SOS_STATUSES, [
      'active',
      'acknowledged',
      'resolved',
      'false_alarm',
    ]);
  });

  test('validateEmergencyContact normalizes valid contacts, phone formatting, and bloodGroup casing', () => {
    const withDefaults = validateEmergencyContact({
      tenantId: ' tenant-101 ',
      contactName: '  Rajesh Verma  ',
      relation: ' Father ',
      phone: '98765-43210',
    });

    assert.deepEqual(withDefaults, {
      valid: true,
      errors: [],
      contact: {
        tenantId: 'tenant-101',
        contactName: 'Rajesh Verma',
        relation: 'Father',
        phone: '9876543210',
        bloodGroup: 'unknown',
        medicalNotes: '',
      },
    });

    const oPositive = validateEmergencyContact({
      tenantId: 'tenant-202',
      contactName: 'Sunita Rao',
      relation: 'Mother',
      phone: '98765 43210',
      bloodGroup: ' o+ ',
      medicalNotes: '  Allergic to penicillin  ',
    });

    assert.deepEqual(oPositive, {
      valid: true,
      errors: [],
      contact: {
        tenantId: 'tenant-202',
        contactName: 'Sunita Rao',
        relation: 'Mother',
        phone: '9876543210',
        bloodGroup: 'O+',
        medicalNotes: 'Allergic to penicillin',
      },
    });

    const abNegative = validateEmergencyContact({
      tenantId: 'tenant-303',
      contactName: 'Kiran Patel',
      relation: 'Guardian',
      phone: '9123456789',
      bloodGroup: 'ab-',
    });

    assert.equal(abNegative.valid, true);
    assert.equal(abNegative.contact.bloodGroup, 'AB-');
  });

  test('validateEmergencyContact collects descriptive errors for invalid fields', () => {
    const invalidResult = validateEmergencyContact({
      tenantId: '   ',
      contactName: 'A',
      relation: 'X',
      phone: '12345',
      bloodGroup: 'Z+',
      medicalNotes: 'N'.repeat(301),
    });

    assert.equal(invalidResult.valid, false);
    assert.equal(invalidResult.contact, null);
    assert.deepEqual(invalidResult.errors, [
      'Tenant ID is required',
      'Emergency contact name must be at least 2 characters',
      'Contact relation is required',
      'Valid 10-digit emergency phone number is required',
      'Invalid blood group',
      'Medical notes cannot exceed 300 characters',
    ]);
  });

  test('classifySosAlert rejects invalid fields and assigns severity and notifyTargets by category', () => {
    assert.deepEqual(
      classifySosAlert({ tenantId: ' ', roomNumber: '101' }),
      { valid: false, error: 'Tenant ID is required' }
    );
    assert.deepEqual(
      classifySosAlert({ tenantId: 't1', roomNumber: '' }),
      { valid: false, error: 'Room number is required' }
    );
    assert.deepEqual(
      classifySosAlert({ tenantId: 't1', roomNumber: '101', category: 'noise' }),
      { valid: false, error: 'Invalid SOS category' }
    );
    assert.deepEqual(
      classifySosAlert({
        tenantId: 't1',
        roomNumber: '101',
        category: 'fire',
        triggeredAt: 'invalid-date',
      }),
      { valid: false, error: 'Valid trigger timestamp is required' }
    );

    const criticalTargets = [
      'warden',
      'property_owner',
      'emergency_contact',
      'local_emergency_services',
    ];
    for (const cat of ['FIRE', 'medical']) {
      const res = classifySosAlert({
        tenantId: ' t1 ',
        roomNumber: ' 204 ',
        category: cat,
        description: '  Smoke in corridor  ',
        triggeredAt: '2026-12-10T14:00:00Z',
      });

      assert.deepEqual(res, {
        valid: true,
        alert: {
          tenantId: 't1',
          roomNumber: '204',
          category: cat.toLowerCase(),
          severity: 'critical',
          description: 'Smoke in corridor',
          notifyTargets: criticalTargets,
          status: 'active',
          triggeredAt: '2026-12-10T14:00:00.000Z',
        },
      });
    }

    const highTargets = ['warden', 'property_owner', 'emergency_contact'];
    for (const cat of ['security', 'POWER_HAZARD']) {
      const res = classifySosAlert({
        tenantId: 't2',
        roomNumber: '305',
        category: cat,
        triggeredAt: '2026-12-10T15:00:00Z',
      });

      assert.equal(res.valid, true);
      assert.equal(res.alert.severity, 'high');
      assert.deepEqual(res.alert.notifyTargets, highTargets);
      assert.equal(res.alert.status, 'active');
    }

    const mediumDefault = classifySosAlert({
      tenantId: 't3',
      roomNumber: '401',
      triggeredAt: '2026-12-10T16:00:00Z',
    });

    assert.deepEqual(mediumDefault, {
      valid: true,
      alert: {
        tenantId: 't3',
        roomNumber: '401',
        category: 'other',
        severity: 'medium',
        description: '',
        notifyTargets: ['warden', 'property_owner'],
        status: 'active',
        triggeredAt: '2026-12-10T16:00:00.000Z',
      },
    });
  });

  test('summarizeActiveSosAlerts validates reference time and summarizes open alerts by status, category, and wait time', () => {
    assert.deepEqual(summarizeActiveSosAlerts([], 'invalid-date'), {
      valid: false,
      error: 'Valid reference timestamp is required',
    });

    const emptySummary = summarizeActiveSosAlerts(
      null,
      new Date('2026-12-10T18:00:00Z')
    );

    assert.deepEqual(emptySummary, {
      valid: true,
      totalOpenCount: 0,
      activeCount: 0,
      acknowledgedCount: 0,
      longestOpenMinutes: 0,
      byCategory: {
        medical: 0,
        security: 0,
        fire: 0,
        power_hazard: 0,
        other: 0,
      },
    });

    const now = new Date('2026-12-10T18:00:00Z');
    const summary = summarizeActiveSosAlerts(
      [
        // 45 minutes open, active, medical
        {
          status: 'active',
          category: 'medical',
          triggeredAt: '2026-12-10T17:15:00Z',
        },
        // 15 minutes open, acknowledged, fire
        {
          status: ' ACKNOWLEDGED ',
          category: 'FIRE',
          triggeredAt: '2026-12-10T17:45:00Z',
        },
        // 5 minutes open, active, security
        {
          status: 'active',
          category: 'security',
          triggeredAt: '2026-12-10T17:55:00Z',
        },
        // Excluded closed/false_alarm/malformed entries
        {
          status: 'resolved',
          category: 'power_hazard',
          triggeredAt: '2026-12-10T12:00:00Z',
        },
        {
          status: 'false_alarm',
          category: 'other',
          triggeredAt: '2026-12-10T13:00:00Z',
        },
        null,
        ['not-an-object'],
      ],
      now
    );

    assert.deepEqual(summary, {
      valid: true,
      totalOpenCount: 3,
      activeCount: 2,
      acknowledgedCount: 1,
      longestOpenMinutes: 45,
      byCategory: {
        medical: 1,
        security: 1,
        fire: 1,
        power_hazard: 0,
        other: 0,
      },
    });
  });
});
