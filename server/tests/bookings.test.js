import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import Booking from '../src/models/Booking.js';
import bookingRoutes from '../src/routes/bookingRoutes.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import * as bookingService from '../src/services/bookingService.js';

const oid = () => new mongoose.Types.ObjectId();

const createTestApp = (mockUser = null) => {
  const testApp = express();
  testApp.use(express.json());
  testApp.use((req, res, next) => {
    if (mockUser) req.user = mockUser;
    next();
  });
  testApp.use('/api/bookings', bookingRoutes);
  testApp.use(errorHandler);
  return testApp;
};

describe('Booking API Endpoints & Service', () => {
  const originals = {};

  beforeEach(() => {
    originals.findById = Booking.findById;
    originals.create = Booking.create;
    originals.find = Booking.find;
    originals.countDocuments = Booking.countDocuments;
    originals.findOneAndUpdate = Booking.findOneAndUpdate;
    originals.findByIdAndUpdate = Booking.findByIdAndUpdate;
    originals.Property = mongoose.models.Property;
  });

  afterEach(() => {
    Booking.findById = originals.findById;
    Booking.create = originals.create;
    Booking.find = originals.find;
    Booking.countDocuments = originals.countDocuments;
    Booking.findOneAndUpdate = originals.findOneAndUpdate;
    Booking.findByIdAndUpdate = originals.findByIdAndUpdate;
    if (originals.Property) {
      mongoose.models.Property = originals.Property;
    } else {
      delete mongoose.models.Property;
    }
  });

  test('POST /api/bookings should return 401 when unauthenticated', async () => {
    const app = createTestApp(null);
    const res = await request(app).post('/api/bookings').send({});
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  test('POST /api/bookings should return 403 when user is not a seeker', async () => {
    const app = createTestApp({ _id: oid(), role: 'owner' });
    const res = await request(app).post('/api/bookings').send({});
    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
  });

  test('POST /api/bookings should return 400 for missing required fields', async () => {
    const app = createTestApp({ _id: oid(), role: 'seeker' });
    const res = await request(app).post('/api/bookings').send({ requestType: 'booking' });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /required/i);
  });

  test('POST /api/bookings should return 400 for invalid propertyId', async () => {
    const app = createTestApp({ _id: oid(), role: 'seeker' });
    const res = await request(app).post('/api/bookings').send({
      propertyId: 'not-an-object-id',
      requestType: 'booking',
      preferredDate: new Date(Date.now() + 86400000).toISOString(),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /Invalid propertyId/i);
  });

  test('POST /api/bookings should return 400 for invalid requestType', async () => {
    const app = createTestApp({ _id: oid(), role: 'seeker' });
    const res = await request(app).post('/api/bookings').send({
      propertyId: oid().toString(),
      requestType: 'stay',
      preferredDate: new Date(Date.now() + 86400000).toISOString(),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /requestType/i);
  });

  test('POST /api/bookings should create a booking for an approved available property', async () => {
    const seekerId = oid();
    const ownerId = oid();
    const propertyId = oid();

    mongoose.models.Property = {
      findById: async (id) => ({
        _id: id,
        ownerId,
        status: 'approved',
        availableBeds: 3,
      }),
    };

    Booking.create = async (doc) => ({
      _id: oid(),
      ...doc,
    });

    const app = createTestApp({ _id: seekerId, role: 'seeker' });
    const res = await request(app).post('/api/bookings').send({
      propertyId: propertyId.toString(),
      requestType: 'booking',
      sharingType: 2,
      preferredDate: new Date(Date.now() + 86400000).toISOString(),
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'pending');
    assert.equal(String(res.body.data.seekerId), String(seekerId));
    assert.equal(String(res.body.data.ownerId), String(ownerId));
  });

  test('GET /api/bookings/my should return paginated seeker bookings', async () => {
    const seekerId = oid();
    const mockBookings = [{ _id: oid(), seekerId, status: 'pending' }];

    Booking.find = () => ({
      sort: () => ({
        skip: () => ({
          limit: () => ({
            exec: async () => mockBookings,
          }),
        }),
      }),
    });
    Booking.countDocuments = async () => 1;

    const app = createTestApp({ _id: seekerId, role: 'seeker' });
    const res = await request(app).get('/api/bookings/my?page=1&limit=10');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.pagination.total, 1);
  });

  test('GET /api/bookings/owner should return incoming requests filtered by status', async () => {
    const ownerId = oid();
    const mockBookings = [{ _id: oid(), ownerId, status: 'pending' }];

    Booking.find = (filter) => {
      assert.equal(filter.status, 'pending');
      return {
        sort: () => ({
          skip: () => ({
            limit: () => ({
              exec: async () => mockBookings,
            }),
          }),
        }),
      };
    };
    Booking.countDocuments = async () => 1;

    const app = createTestApp({ _id: ownerId, role: 'owner' });
    const res = await request(app).get('/api/bookings/owner?status=pending');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.length, 1);
  });

  test('PATCH /api/bookings/:id/status should confirm bed booking and decrement availableBeds', async () => {
    const ownerId = oid();
    const bookingId = oid();
    const propertyId = oid();
    let decremented = false;

    Booking.findById = async () => ({
      _id: bookingId,
      ownerId,
      seekerId: oid(),
      propertyId,
      requestType: 'booking',
      status: 'pending',
    });

    Booking.findOneAndUpdate = async () => ({
      _id: bookingId,
      status: 'confirmed',
    });

    mongoose.models.Property = {
      findOneAndUpdate: async (query, update) => {
        assert.deepEqual(update, { $inc: { availableBeds: -1 } });
        decremented = true;
        return { _id: propertyId, availableBeds: 2 };
      },
    };

    const app = createTestApp({ _id: ownerId, role: 'owner' });
    const res = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .send({ status: 'confirmed' });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'confirmed');
    assert.equal(decremented, true);
  });

  test('PATCH /api/bookings/:id/status should NOT decrement beds for visit requests', async () => {
    const ownerId = oid();
    const bookingId = oid();
    let propertyUpdated = false;

    Booking.findById = async () => ({
      _id: bookingId,
      ownerId,
      seekerId: oid(),
      propertyId: oid(),
      requestType: 'visit',
      status: 'pending',
    });

    Booking.findOneAndUpdate = async () => ({
      _id: bookingId,
      status: 'confirmed',
    });

    mongoose.models.Property = {
      findOneAndUpdate: async () => {
        propertyUpdated = true;
        return {};
      },
    };

    const app = createTestApp({ _id: ownerId, role: 'owner' });
    const res = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .send({ status: 'confirmed' });

    assert.equal(res.status, 200);
    assert.equal(propertyUpdated, false);
  });

  test('PATCH /api/bookings/:id/status should allow seeker to cancel pending booking', async () => {
    const seekerId = oid();
    const bookingId = oid();

    Booking.findById = async () => ({
      _id: bookingId,
      ownerId: oid(),
      seekerId,
      propertyId: oid(),
      requestType: 'booking',
      status: 'pending',
    });

    Booking.findOneAndUpdate = async () => ({
      _id: bookingId,
      status: 'cancelled',
    });

    const app = createTestApp({ _id: seekerId, role: 'seeker' });
    const res = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .send({ status: 'cancelled' });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'cancelled');
  });

  test('PATCH /api/bookings/:id/status should reject invalid status transitions', async () => {
    const ownerId = oid();
    const bookingId = oid();

    Booking.findById = async () => ({
      _id: bookingId,
      ownerId,
      seekerId: oid(),
      propertyId: oid(),
      requestType: 'booking',
      status: 'confirmed',
    });

    const app = createTestApp({ _id: ownerId, role: 'owner' });
    const res = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .send({ status: 'rejected' });

    assert.equal(res.status, 400);
    assert.match(res.body.message, /Cannot change status/);
  });

  test('Concurrent reservation safety: should rollback booking if no beds remain', async () => {
    const ownerId = oid();
    const bookingId = oid();
    let rolledBack = false;

    Booking.findById = async () => ({
      _id: bookingId,
      ownerId,
      seekerId: oid(),
      propertyId: oid(),
      requestType: 'booking',
      status: 'pending',
    });

    Booking.findOneAndUpdate = async () => ({ _id: bookingId, status: 'confirmed' });
    Booking.findByIdAndUpdate = async (id, update) => {
      if (update.status === 'pending') rolledBack = true;
      return { _id: id, ...update };
    };

    mongoose.models.Property = {
      findOneAndUpdate: async () => null, // Simulate 0 beds left
    };

    await assert.rejects(
      () => bookingService.updateBookingStatus(bookingId.toString(), { _id: ownerId, role: 'owner' }, 'confirmed'),
      (err) => err.statusCode === 409
    );
    assert.equal(rolledBack, true);
  });
});
