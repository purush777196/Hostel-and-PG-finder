import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPropertyFilterQuery,
  buildPropertySortOption,
} from '../src/utils/propertyQueryBuilder.js';

describe('propertyQueryBuilder Utility', () => {
  test('applies status: "active" and isApproved: true by default (publicOnly: true)', () => {
    assert.deepEqual(buildPropertyFilterQuery(), {
      status: 'active',
      isApproved: true,
    });
    assert.deepEqual(buildPropertyFilterQuery({}), {
      status: 'active',
      isApproved: true,
    });
    assert.deepEqual(buildPropertyFilterQuery({}, { publicOnly: false }), {});
  });

  test('matches city case-insensitively with escaped regex special characters', () => {
    const filter = buildPropertyFilterQuery({ city: 'Gachibowli (Phase 2)' });
    const cityRegex = filter['location.city'];

    assert.ok(cityRegex instanceof RegExp);
    assert.equal(cityRegex.flags, 'i');
    assert.equal(cityRegex.test('gachibowli (phase 2)'), true);
    assert.equal(cityRegex.test('Gachibowli (Phase 2)'), true);
    assert.equal(cityRegex.test('Gachibowli Phase 2'), false);
  });

  test('filters valid genderType values and ignores invalid values', () => {
    for (const genderType of ['boys', 'girls', 'co-ed']) {
      const filter = buildPropertyFilterQuery({ genderType });
      assert.equal(filter.genderType, genderType);
    }

    const invalidFilter = buildPropertyFilterQuery({ genderType: 'family' });
    assert.equal(Object.hasOwn(invalidFilter, 'genderType'), false);
  });

  test('builds rooms.$elemMatch.monthlyRent filter for minRent and maxRent together and individually', () => {
    const minOnly = buildPropertyFilterQuery({ minRent: '5000' });
    assert.deepEqual(minOnly.rooms, {
      $elemMatch: { monthlyRent: { $gte: 5000 } },
    });

    const maxOnly = buildPropertyFilterQuery({ maxRent: 12000 });
    assert.deepEqual(maxOnly.rooms, {
      $elemMatch: { monthlyRent: { $lte: 12000 } },
    });

    const both = buildPropertyFilterQuery({ minRent: '5000', maxRent: '12000' });
    assert.deepEqual(both.rooms, {
      $elemMatch: { monthlyRent: { $gte: 5000, $lte: 12000 } },
    });

    const invalidRent = buildPropertyFilterQuery({ minRent: '-100', maxRent: 'abc' });
    assert.equal(Object.hasOwn(invalidRent, 'rooms'), false);
  });

  test('filters amenities with $all for both comma-separated string and array inputs', () => {
    const fromString = buildPropertyFilterQuery({ amenities: 'wifi,ac' });
    assert.deepEqual(fromString.amenities, { $all: ['wifi', 'ac'] });

    const fromArray = buildPropertyFilterQuery({ amenities: ['wifi', 'ac'] });
    assert.deepEqual(fromArray.amenities, { $all: ['wifi', 'ac'] });
  });

  test('buildPropertySortOption maps known sort keys and falls back to newest', () => {
    assert.deepEqual(buildPropertySortOption('price_asc'), {
      startingRent: 1,
      createdAt: -1,
    });
    assert.deepEqual(buildPropertySortOption('price_desc'), {
      startingRent: -1,
      createdAt: -1,
    });
    assert.deepEqual(buildPropertySortOption('rating'), {
      averageRating: -1,
      createdAt: -1,
    });
    assert.deepEqual(buildPropertySortOption('newest'), { createdAt: -1 });
    assert.deepEqual(buildPropertySortOption('unknown'), { createdAt: -1 });
    assert.deepEqual(buildPropertySortOption(''), { createdAt: -1 });
    assert.deepEqual(buildPropertySortOption(), { createdAt: -1 });
  });
});
