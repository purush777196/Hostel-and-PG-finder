import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  stripHtmlTags,
  sanitizeObjectKeys,
  sanitizePropertyTextFields,
} from '../src/utils/sanitizeInput.js';

describe('sanitizeInput Utility', () => {
  test('stripHtmlTags strips HTML tags and trims strings while preserving non-strings', () => {
    assert.equal(stripHtmlTags('<script>alert(1)</script>  Clean PG  '), 'alert(1)  Clean PG');
    assert.equal(stripHtmlTags('<b>Spacious</b> room'), 'Spacious room');
    assert.equal(stripHtmlTags('   <p>Quiet Hostel</p>   '), 'Quiet Hostel');
    assert.equal(stripHtmlTags(123), 123);
    assert.equal(stripHtmlTags(null), null);
    assert.equal(stripHtmlTags(undefined), undefined);
  });

  test('sanitizeObjectKeys recursively strips $-prefixed and dot-containing keys', () => {
    const input = {
      name: 'Sunrise PG',
      $gt: 5000,
      'location.city': 'Hyderabad',
      nested: {
        safe: true,
        $ne: null,
        items: [
          { label: 'Wi-Fi', $where: '1===1' },
          { 'room.rent': 8000, beds: 4 },
          'plain-string',
          42,
        ],
      },
    };

    assert.deepEqual(sanitizeObjectKeys(input), {
      name: 'Sunrise PG',
      nested: {
        safe: true,
        items: [{ label: 'Wi-Fi' }, { beds: 4 }, 'plain-string', 42],
      },
    });
    assert.equal(sanitizeObjectKeys('hello'), 'hello');
    assert.equal(sanitizeObjectKeys(99), 99);
    assert.equal(sanitizeObjectKeys(null), null);
  });

  test('sanitizePropertyTextFields sanitizes text fields without mutating the original payload', () => {
    const original = {
      name: '  <h1>Royal PG</h1>  ',
      description: '<p>Near <b>Metro</b> station</p>',
      location: {
        city: 'Hyderabad',
        address: ' <i>Plot 12, Madhapur</i> ',
      },
      rules: [' <b>No smoking</b> ', 'Gate closes at 11 PM', 100],
      status: 'active',
    };
    const snapshot = structuredClone(original);

    const sanitized = sanitizePropertyTextFields(original);

    assert.deepEqual(sanitized, {
      name: 'Royal PG',
      description: 'Near Metro station',
      location: {
        city: 'Hyderabad',
        address: 'Plot 12, Madhapur',
      },
      rules: ['No smoking', 'Gate closes at 11 PM', 100],
      status: 'active',
    });
    assert.deepEqual(original, snapshot);
    assert.notEqual(sanitized, original);
    assert.notEqual(sanitized.location, original.location);
    assert.notEqual(sanitized.rules, original.rules);
  });
});
