import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { validatePagination } from '../src/middleware/validatePagination.js';

const invokeMiddleware = (query = {}, options) => {
  const req = { query };
  let statusCode = null;
  let payload = null;
  let nextCalled = false;

  const res = {
    status(code) {
      statusCode = code;
      return res;
    },
    json(data) {
      payload = data;
      return res;
    },
  };

  const next = () => {
    nextCalled = true;
  };

  validatePagination(options)(req, res, next);
  return { req, statusCode, payload, nextCalled };
};

describe('validatePagination Middleware', () => {
  test('attaches default req.pagination and calls next() when query params are omitted', () => {
    const result = invokeMiddleware({});

    assert.equal(result.nextCalled, true);
    assert.equal(result.statusCode, null);
    assert.equal(result.payload, null);
    assert.deepEqual(result.req.pagination, {
      page: 1,
      limit: 10,
      skip: 0,
    });
  });

  test('computes skip accurately for valid page and limit query params', () => {
    const result = invokeMiddleware({ page: '3', limit: '20' });

    assert.equal(result.nextCalled, true);
    assert.equal(result.statusCode, null);
    assert.deepEqual(result.req.pagination, {
      page: 3,
      limit: 20,
      skip: 40,
    });
  });

  test('clamps limit to maxLimit and calls next()', () => {
    const result = invokeMiddleware({ page: '2', limit: '500' });

    assert.equal(result.nextCalled, true);
    assert.equal(result.statusCode, null);
    assert.deepEqual(result.req.pagination, {
      page: 2,
      limit: 50,
      skip: 50,
    });
  });

  for (const invalidVal of ['0', '-1', 'abc', '2.5']) {
    test(`returns 400 and skips next() for invalid page "${invalidVal}"`, () => {
      const result = invokeMiddleware({ page: invalidVal });

      assert.equal(result.nextCalled, false);
      assert.equal(result.statusCode, 400);
      assert.equal(result.payload.success, false);
      assert.equal(result.payload.message, 'Invalid pagination parameters');
      assert.ok(Array.isArray(result.payload.errors));
      assert.ok(result.payload.errors.some((err) => /page/i.test(err)));
    });

    test(`returns 400 and skips next() for invalid limit "${invalidVal}"`, () => {
      const result = invokeMiddleware({ limit: invalidVal });

      assert.equal(result.nextCalled, false);
      assert.equal(result.statusCode, 400);
      assert.equal(result.payload.success, false);
      assert.equal(result.payload.message, 'Invalid pagination parameters');
      assert.ok(Array.isArray(result.payload.errors));
      assert.ok(result.payload.errors.some((err) => /limit/i.test(err)));
    });
  }
});
