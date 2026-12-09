import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  VALID_ITEM_CONDITIONS,
  INSPECTION_TYPES,
  validateInspectionChecklist,
  compareRoomInspections,
} from '../src/utils/roomInspectionHelper.js';

describe('roomInspectionHelper Utility', () => {
  test('exports expected item condition and inspection type constants', () => {
    assert.deepEqual(VALID_ITEM_CONDITIONS, ['good', 'fair', 'damaged', 'missing']);
    assert.deepEqual(INSPECTION_TYPES, ['move_in', 'move_out', 'routine']);
  });

  test('validateInspectionChecklist normalizes valid checklists, defaults inspectionType, and clamps costs', () => {
    const result = validateInspectionChecklist({
      roomId: ' room-101 ',
      tenantId: ' tenant-22 ',
      inspectedAt: '2026-12-10T10:30:00Z',
      items: [
        { name: '  Study Desk  ', condition: ' GOOD ', replacementCost: 3500.456 },
        { name: 'Chair', condition: 'Fair', replacementCost: -200 },
        { name: 'Mattress', condition: 'good' },
      ],
    });

    assert.deepEqual(result, {
      valid: true,
      errors: [],
      report: {
        roomId: 'room-101',
        tenantId: 'tenant-22',
        inspectionType: 'move_in',
        inspectedAt: '2026-12-10T10:30:00.000Z',
        items: [
          { name: 'Study Desk', condition: 'good', replacementCost: 3500.46 },
          { name: 'Chair', condition: 'fair', replacementCost: 0 },
          { name: 'Mattress', condition: 'good', replacementCost: 0 },
        ],
      },
    });
  });

  test('validateInspectionChecklist collects descriptive errors for invalid metadata, empty items, duplicates, and conditions', () => {
    const missingTopLevel = validateInspectionChecklist({
      roomId: '   ',
      tenantId: '',
      inspectionType: 'annual',
      inspectedAt: 'invalid-date',
      items: [],
    });

    assert.equal(missingTopLevel.valid, false);
    assert.equal(missingTopLevel.report, null);
    assert.deepEqual(missingTopLevel.errors, [
      'Room ID is required',
      'Tenant ID is required',
      'Invalid inspection type',
      'Valid inspection timestamp is required',
      'At least one inventory item is required',
    ]);

    const itemErrors = validateInspectionChecklist({
      roomId: 'room-102',
      tenantId: 'tenant-55',
      inspectionType: 'MOVE_OUT',
      inspectedAt: new Date('2026-12-12T08:00:00Z'),
      items: [
        { name: 'Ceiling Fan', condition: 'good', replacementCost: 2200 },
        { name: ' ceiling fan ', condition: 'fair', replacementCost: 2200 },
        { name: '   ', condition: 'good' },
        { name: 'Wardrobe', condition: 'broken' },
      ],
    });

    assert.equal(itemErrors.valid, false);
    assert.equal(itemErrors.report, null);
    assert.deepEqual(itemErrors.errors, [
      'Duplicate inventory item names are not allowed',
      'Each inventory item must have a valid name',
      'Invalid condition for item: Wardrobe',
    ]);
  });

  test('compareRoomInspections returns empty summary for empty or invalid inputs', () => {
    assert.deepEqual(compareRoomInspections(), {
      totalItemsChecked: 0,
      degradedCount: 0,
      totalDamageCharge: 0,
      itemizedFindings: [],
    });

    assert.deepEqual(
      compareRoomInspections({
        moveInItems: null,
        moveOutItems: [
          null,
          { name: '', condition: 'damaged', replacementCost: 500 },
          { name: 'Lamp', condition: 'broken', replacementCost: 500 },
        ],
      }),
      {
        totalItemsChecked: 0,
        degradedCount: 0,
        totalDamageCharge: 0,
        itemizedFindings: [],
      }
    );
  });

  test('compareRoomInspections computes wear-and-tear exemptions, damage/missing charges, and baseline defaults', () => {
    const comparison = compareRoomInspections({
      moveInItems: [
        { name: 'Wall Paint', condition: 'good', replacementCost: 4000 },
        { name: 'Study Table', condition: 'good', replacementCost: 3000.5 },
        { name: 'Curtains', condition: 'damaged', replacementCost: 800 },
        { name: 'Bed Frame', condition: 'good', replacementCost: 5000 },
      ],
      moveOutItems: [
        // good -> fair: normal wear and tear (degraded, 0 charge)
        { name: 'wall paint', condition: 'fair' },
        // good -> damaged: 50% of 3000.50 = 1500.25
        { name: 'Study Table', condition: 'DAMAGED' },
        // already damaged -> damaged: unchanged (not degraded, 0 charge)
        { name: 'Curtains', condition: 'damaged' },
        // good -> good: unchanged
        { name: 'Bed Frame', condition: 'good' },
        // omitted from moveInItems (defaults to good) -> missing: 100% = 1200.75
        { name: 'Room Key Set', condition: 'missing', replacementCost: 1200.75 },
      ],
    });

    assert.deepEqual(comparison, {
      totalItemsChecked: 5,
      degradedCount: 3,
      totalDamageCharge: 2701,
      itemizedFindings: [
        {
          name: 'wall paint',
          moveInCondition: 'good',
          moveOutCondition: 'fair',
          isDegraded: true,
          chargeAmount: 0,
        },
        {
          name: 'Study Table',
          moveInCondition: 'good',
          moveOutCondition: 'damaged',
          isDegraded: true,
          chargeAmount: 1500.25,
        },
        {
          name: 'Curtains',
          moveInCondition: 'damaged',
          moveOutCondition: 'damaged',
          isDegraded: false,
          chargeAmount: 0,
        },
        {
          name: 'Bed Frame',
          moveInCondition: 'good',
          moveOutCondition: 'good',
          isDegraded: false,
          chargeAmount: 0,
        },
        {
          name: 'Room Key Set',
          moveInCondition: 'good',
          moveOutCondition: 'missing',
          isDegraded: true,
          chargeAmount: 1200.75,
        },
      ],
    });
  });
});
