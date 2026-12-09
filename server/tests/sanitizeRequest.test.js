import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeRequest,
  sanitizePropertyBody,
} from '../src/middleware/sanitizeRequest.js';

const invokeMiddleware = (middleware, req = {}) => {
  let nextCalled = false;
  middleware(req, {}, () => {
    nextCalled = true;
  });
  return { req, nextCalled };
};

describe('sanitizeRequest & sanitizePropertyBody Middleware', () => {
  test('sanitizeRequest removes $-prefixed and dot-containing keys from req.body and req.query in-place', () => {
    const queryRef = {
      city: 'Bengaluru',
      $where: 'this.price > 0',
      'location.pincode': '560001',
    };
    const req = {
      body: {
        name: 'Sunrise PG',
        $ne: null,
        'location.city': 'Bengaluru',
        nested: {
          safeField: 'ok',
          $gt: 100,
          'inner.key': 'bad',
        },
      },
      query: queryRef,
    };

    const result = invokeMiddleware(sanitizeRequest, req);

    assert.equal(result.nextCalled, true);
    assert.deepEqual(req.body, {
      name: 'Sunrise PG',
      nested: {
        safeField: 'ok',
      },
    });
    assert.equal(req.query, queryRef);
    assert.deepEqual(req.query, { city: 'Bengaluru' });
  });

  test('sanitizeRequest safely calls next() when req.body or req.query is undefined or empty', () => {
    const missingRes = invokeMiddleware(sanitizeRequest, {});
    assert.equal(missingRes.nextCalled, true);

    const emptyRes = invokeMiddleware(sanitizeRequest, { body: {}, query: {} });
    assert.equal(emptyRes.nextCalled, true);
    assert.deepEqual(emptyRes.req.body, {});
    assert.deepEqual(emptyRes.req.query, {});
  });

  test('sanitizePropertyBody strips HTML tags from property text fields while preserving non-text fields', () => {
    const req = {
      body: {
        name: ' <b>Metro View PG</b> ',
        description: '<script>alert(1)</script>Quiet stay near campus',
        genderType: 'co-ed',
        status: 'active',
        location: {
          city: 'Hyderabad',
          address: ' <i>Plot 45, Madhapur</i> ',
        },
        rules: [' <b>No smoking</b> ', 'Quiet hours after 10 PM'],
        rooms: [{ sharingType: '2-sharing', monthlyRent: 9000, totalBeds: 6, availableBeds: 2 }],
      },
    };

    const result = invokeMiddleware(sanitizePropertyBody, req);

    assert.equal(result.nextCalled, true);
    assert.deepEqual(req.body, {
      name: 'Metro View PG',
      description: 'alert(1)Quiet stay near campus',
      genderType: 'co-ed',
      status: 'active',
      location: {
        city: 'Hyderabad',
        address: 'Plot 45, Madhapur',
      },
      rules: ['No smoking', 'Quiet hours after 10 PM'],
      rooms: [{ sharingType: '2-sharing', monthlyRent: 9000, totalBeds: 6, availableBeds: 2 }],
    });
  });
});
