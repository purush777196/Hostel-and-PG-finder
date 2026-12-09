import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { buildPaginationMeta } from '../src/utils/paginationResponse.js';

describe('paginationResponse Utility', () => {
  test('returns accurate metadata for the first page', () => {
    assert.deepEqual(buildPaginationMeta({ page: 1, limit: 10, totalItems: 35 }), {
      page: 1,
      limit: 10,
      totalItems: 35,
      totalPages: 4,
      hasNextPage: true,
      hasPrevPage: false,
    });
  });

  test('returns hasNextPage: true and hasPrevPage: true for a middle page', () => {
    assert.deepEqual(buildPaginationMeta({ page: 2, limit: 10, totalItems: 35 }), {
      page: 2,
      limit: 10,
      totalItems: 35,
      totalPages: 4,
      hasNextPage: true,
      hasPrevPage: true,
    });
  });

  test('returns hasNextPage: false and hasPrevPage: true for the final page', () => {
    assert.deepEqual(buildPaginationMeta({ page: 4, limit: 10, totalItems: 35 }), {
      page: 4,
      limit: 10,
      totalItems: 35,
      totalPages: 4,
      hasNextPage: false,
      hasPrevPage: true,
    });
  });

  test('returns zero totalPages and false navigation flags for an empty dataset', () => {
    assert.deepEqual(buildPaginationMeta({ page: 1, limit: 10, totalItems: 0 }), {
      page: 1,
      limit: 10,
      totalItems: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    });
  });

  test('normalizes missing or invalid inputs without NaN or negative counts', () => {
    assert.deepEqual(buildPaginationMeta(), {
      page: 1,
      limit: 10,
      totalItems: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    });

    assert.deepEqual(buildPaginationMeta({ page: -2, limit: 0, totalItems: -5 }), {
      page: 1,
      limit: 10,
      totalItems: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    });

    assert.deepEqual(buildPaginationMeta({ page: 'abc', limit: NaN, totalItems: 'bad' }), {
      page: 1,
      limit: 10,
      totalItems: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    });
  });
});
