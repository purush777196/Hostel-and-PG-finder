import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import Booking from '../src/models/Booking.js';
import Review from '../src/models/Review.js';
import adminRoutes from '../src/routes/adminRoutes.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const oid = () => new mongoose.Types.ObjectId();

const createTestApp = (mockUser = null) => {
  const testApp = express();
  testApp.use(express.json());
  testApp.use((req, res, next) => {
    if (mockUser) req.user = mockUser;
    next();
  });
  testApp.use('/api/admin', adminRoutes);
  testApp.use(errorHandler);
  return testApp;
};

describe('Admin Moderation API Endpoints', () => {
  const originals = {};

  beforeEach(() => {
    originals.bookingCount = Booking.countDocuments;
    originals.reviewCount = Review.countDocuments;
    originals.Property = mongoose.models.Property;
  });

  afterEach(() => {
    Booking.countDocuments = originals.bookingCount;
    Review.countDocuments = originals.reviewCount;
    if (originals.Property) {
      mongoose.models.Property = originals.Property;
    } else {
      delete mongoose.models.Property;
    }
  });

  test('Non-admin users should receive 403 on admin routes', async () => {
    const app = createTestApp({ _id: oid(), role: 'seeker' });
    const res = await request(app).get('/api/admin/properties/pending');
    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
  });

  test('GET /api/admin/properties/pending should return paginated pending properties for admin', async () => {
    const pendingList = [{ _id: oid(), name: 'Sunrise PG', status: 'pending' }];
    mongoose.models.Property = {
      find: () => ({
        select: () => ({
          sort: () => ({
            skip: () => ({
              limit: () => ({
                exec: async () => pendingList,
              }),
            }),
          }),
        }),
      }),
      countDocuments: async () => 1,
    };

    const app = createTestApp({ _id: oid(), role: 'admin' });
    const res = await request(app).get('/api/admin/properties/pending?page=1&limit=10');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.totalPending, 1);
  });

  test('PATCH /api/admin/properties/:id/approve should approve a pending property', async () => {
    const propertyId = oid();
    mongoose.models.Property = {
      findById: async () => ({ _id: propertyId, status: 'pending' }),
      findByIdAndUpdate: async (id, update) => ({ _id: id, ...update }),
    };

    const app = createTestApp({ _id: oid(), role: 'admin' });
    const res = await request(app).patch(`/api/admin/properties/${propertyId}/approve`);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'approved');
    assert.equal(res.body.data.isApproved, true);
  });

  test('PATCH /api/admin/properties/:id/reject should reject a pending property with reason', async () => {
    const propertyId = oid();
    mongoose.models.Property = {
      findById: async () => ({ _id: propertyId, status: 'pending' }),
      findByIdAndUpdate: async (id, update) => ({ _id: id, ...update }),
    };

    const app = createTestApp({ _id: oid(), role: 'admin' });
    const res = await request(app)
      .patch(`/api/admin/properties/${propertyId}/reject`)
      .send({ reason: 'Incomplete address details' });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'rejected');
    assert.equal(res.body.data.rejectionReason, 'Incomplete address details');
  });

  test('PATCH /api/admin/properties/:id/reject should return 400 when rejection reason is missing', async () => {
    const app = createTestApp({ _id: oid(), role: 'admin' });
    const res = await request(app)
      .patch(`/api/admin/properties/${oid()}/reject`)
      .send({});

    assert.equal(res.status, 400);
    assert.match(res.body.message, /reason is required/i);
  });

  test('PATCH /api/admin/properties/:id/approve should return 400 for invalid property ID', async () => {
    const app = createTestApp({ _id: oid(), role: 'admin' });
    const res = await request(app).patch('/api/admin/properties/invalid-id/approve');

    assert.equal(res.status, 400);
    assert.match(res.body.message, /Invalid property ID/i);
  });

  test('PATCH /api/admin/properties/:id/approve should return 404 for nonexistent property', async () => {
    mongoose.models.Property = { findById: async () => null };
    const app = createTestApp({ _id: oid(), role: 'admin' });
    const res = await request(app).patch(`/api/admin/properties/${oid()}/approve`);

    assert.equal(res.status, 404);
  });

  test('PATCH /api/admin/properties/:id/approve should return 400 for already approved property', async () => {
    const propertyId = oid();
    mongoose.models.Property = {
      findById: async () => ({ _id: propertyId, status: 'approved' }),
    };

    const app = createTestApp({ _id: oid(), role: 'admin' });
    const res = await request(app).patch(`/api/admin/properties/${propertyId}/approve`);

    assert.equal(res.status, 400);
    assert.match(res.body.message, /already approved/i);
  });

  test('PATCH /api/admin/properties/:id/reject should return 400 for already rejected property', async () => {
    const propertyId = oid();
    mongoose.models.Property = {
      findById: async () => ({ _id: propertyId, status: 'rejected' }),
    };

    const app = createTestApp({ _id: oid(), role: 'admin' });
    const res = await request(app)
      .patch(`/api/admin/properties/${propertyId}/reject`)
      .send({ reason: 'Duplicate' });

    assert.equal(res.status, 400);
    assert.match(res.body.message, /already rejected/i);
  });

  test('GET /api/admin/dashboard should return summary statistics', async () => {
    Booking.countDocuments = async (filter) => (filter.status === 'pending' ? 3 : 10);
    Review.countDocuments = async () => 25;
    mongoose.models.Property = {
      countDocuments: async (filter) => {
        if (filter.status === 'pending') return 2;
        if (filter.status === 'approved') return 7;
        if (filter.status === 'rejected') return 1;
        return 10;
      },
    };

    const app = createTestApp({ _id: oid(), role: 'admin' });
    const res = await request(app).get('/api/admin/dashboard');

    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, {
      totalBookings: 10,
      pendingBookings: 3,
      totalReviews: 25,
      totalProperties: 10,
      pendingProperties: 2,
      approvedProperties: 7,
      rejectedProperties: 1,
    });
  });
});
