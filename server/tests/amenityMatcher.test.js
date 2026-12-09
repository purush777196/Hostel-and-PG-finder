import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  STANDARD_AMENITIES,
  STANDARD_HOUSE_RULES,
  normalizeSlugList,
  calculateAmenityMatch,
  checkHouseRulesCompatibility,
} from '../src/utils/amenityMatcher.js';

describe('amenityMatcher Utility', () => {
  test('normalizeSlugList normalizes whitespace/casing/delimiters, deduplicates, and handles non-arrays', () => {
    assert.ok(STANDARD_AMENITIES.includes('power_backup'));
    assert.ok(STANDARD_HOUSE_RULES.includes('no_curfew'));

    assert.deepEqual(
      normalizeSlugList([
        '  Power Backup ',
        'attached-washroom',
        'power-backup',
        '',
        '   ',
        'WiFi',
        'WIFI',
      ]),
      ['power_backup', 'attached_washroom', 'wifi']
    );

    assert.deepEqual(normalizeSlugList(undefined), []);
    assert.deepEqual(normalizeSlugList(null), []);
    assert.deepEqual(normalizeSlugList({}), []);
  });

  test('calculateAmenityMatch computes matchPercentage, matched, and missing slugs', () => {
    assert.deepEqual(calculateAmenityMatch(['wifi', 'ac'], []), {
      matchPercentage: 100,
      matched: [],
      missing: [],
    });

    assert.deepEqual(
      calculateAmenityMatch(
        ['WiFi', 'Power Backup', 'CCTV'],
        ['wifi', 'power-backup', 'ac']
      ),
      {
        matchPercentage: 67,
        matched: ['wifi', 'power_backup'],
        missing: ['ac'],
      }
    );

    assert.deepEqual(
      calculateAmenityMatch(['wifi', 'ac', 'laundry'], ['WiFi', 'AC', 'Laundry']),
      {
        matchPercentage: 100,
        matched: ['wifi', 'ac', 'laundry'],
        missing: [],
      }
    );

    assert.deepEqual(
      calculateAmenityMatch(['wifi'], ['ac', 'parking']),
      {
        matchPercentage: 0,
        matched: [],
        missing: ['ac', 'parking'],
      }
    );
  });

  test('checkHouseRulesCompatibility checks normalized rule satisfaction and unmetRules', () => {
    assert.deepEqual(
      checkHouseRulesCompatibility(['No-Curfew', 'Veg Only'], ['no curfew', 'veg_only']),
      {
        compatible: true,
        unmetRules: [],
      }
    );

    assert.deepEqual(checkHouseRulesCompatibility(['no_smoking'], []), {
      compatible: true,
      unmetRules: [],
    });

    assert.deepEqual(
      checkHouseRulesCompatibility(
        ['No Curfew', 'No Smoking'],
        ['no-curfew', 'Guests Allowed', 'pets-allowed']
      ),
      {
        compatible: false,
        unmetRules: ['guests_allowed', 'pets_allowed'],
      }
    );
  });
});
