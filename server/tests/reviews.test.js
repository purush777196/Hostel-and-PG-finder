import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import Review from '../src/models/Review.js';
import reviewRoutes from '../src/routes/reviewRoutes.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const oid = () => new mongoose.Types.ObjectId();

const createTestApp = (mockUser = null) => {
  const testApp = express();
  testApp.use(express.json());
  testApp.use((req, res, next) => {
    if (mockUser) req.user = mockUser;
    next();
  });
  testApp.use('/api/reviews', reviewRoutes);
  testApp.use(errorHandler);
  return testApp;
};

describe('Reviews API Endpoints', () => {
  const originals = {};

  beforeEach(() => {
    originals.findOne = Review.findOne;
    originals.create = Review.create;
    originals.find = Review.find;
    originals.countDocuments = Review.countDocuments;
    originals.aggregate = Review.aggregate;
    originals.findById = Review.findById;
    originals.findByIdAndUpdate = Review.findByIdAndUpdate;
    originals.findByIdAndDelete = Review.findByIdAndDelete;
    originals.calculateAverageRating = Review.calculateAverageRating;
    originals.Property = mongoose.models.Property;
  });

  afterEach(() => {
    Review.findOne = originals.findOne;
    Review.create = originals.create;
    Review.find = originals.find;
    Review.countDocuments = originals.countDocuments;
    Review.aggregate = originals.aggregate;
    Review.findById = originals.findById;
    Review.findByIdAndUpdate = originals.findByIdAndUpdate;
    Review.findByIdAndDelete = originals.findByIdAndDelete;
    Review.calculateAverageRating = originals.calculateAverageRating;
    if (originals.Property) {
      mongoose.models.Property = originals.Property;
    } else {
      delete mongoose.models.Property;
    }
  });

  test('POST /api/reviews/:propertyId should create a review and recalculate rating', async () => {
    const userId = oid();
    const propertyId = oid();
    let recalculated = false;

    mongoose.models.Property = { findById: async (id) => ({ _id: id }) };
    Review.findOne = async () => null;
    Review.create = async (doc) => ({ _id: oid(), ...doc });
    Review.calculateAverageRating = async () => {
      recalculated = true;
      return { averageRating: 5, reviewCount: 1 };
    };

    const app = createTestApp({ _id: userId, role: 'seeker' });
    const res = await request(app)
      .post(`/api/reviews/${propertyId}`)
      .send({ rating: 5, comment: 'Great hostel with clean rooms!' });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.rating, 5);
    assert.equal(recalculated, true);
  });

  test('POST /api/reviews/:propertyId should reject invalid rating', async () => {
    const app = createTestApp({ _id: oid(), role: 'seeker' });
    const res = await request(app)
      .post(`/api/reviews/${oid()}`)
      .send({ rating: 6, comment: 'Invalid rating test.' });

    assert.equal(res.status, 400);
    assert.match(res.body.message, /Rating/);
  });

  test('POST /api/reviews/:propertyId should reject empty comments', async () => {
    const app = createTestApp({ _id: oid(), role: 'seeker' });
    const res = await request(app)
      .post(`/api/reviews/${oid()}`)
      .send({ rating: 4, comment: '   ' });

    assert.equal(res.status, 400);
    assert.match(res.body.message, /Comment/);
  });

  test('POST /api/reviews/:propertyId should return 409 for duplicate review', async () => {
    const userId = oid();
    const propertyId = oid();

    mongoose.models.Property = { findById: async (id) => ({ _id: id }) };
    Review.findOne = async () => ({ _id: oid(), userId, propertyId });

    const app = createTestApp({ _id: userId, role: 'seeker' });
    const res = await request(app)
      .post(`/api/reviews/${propertyId}`)
      .send({ rating: 4, comment: 'Trying to review twice.' });

    assert.equal(res.status, 409);
    assert.match(res.body.message, /already reviewed/i);
  });

  test('GET /api/reviews/:propertyId should return public paginated reviews and summary', async () => {
    const propertyId = oid();
    const mockReviews = [{ _id: oid(), propertyId, rating: 4, comment: 'Nice place!' }];

    Review.find = () => ({
      sort: () => ({
        skip: () => ({
          limit: () => ({
            exec: async () => mockReviews,
          }),
        }),
      }),
    });
    Review.countDocuments = async () => 1;
    Review.aggregate = async () => [{ _id: propertyId, averageRating: 4, reviewCount: 1 }];

    const app = createTestApp(null); // Public
    const res = await request(app).get(`/api/reviews/${propertyId}?page=1&limit=5`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.length, 1);
    assert.deepEqual(res.body.summary, { averageRating: 4, reviewCount: 1 });
    assert.equal(res.body.pagination.total, 1);
  });

  test('GET /api/reviews/:propertyId should return zero summary when no reviews exist', async () => {
    const propertyId = oid();

    Review.find = () => ({
      sort: () => ({
        skip: () => ({
          limit: () => ({
            exec: async () => [],
          }),
        }),
      }),
    });
    Review.countDocuments = async () => 0;
    Review.aggregate = async () => [];

    const app = createTestApp(null);
    const res = await request(app).get(`/api/reviews/${propertyId}`);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body.summary, { averageRating: 0, reviewCount: 0 });
  });

  test('PATCH /api/reviews/:reviewId should allow owner to update review and recalculate', async () => {
    const userId = oid();
    const reviewId = oid();
    const propertyId = oid();
    let recalculated = false;

    Review.findById = async () => ({ _id: reviewId, userId, propertyId, rating: 3 });
    Review.findByIdAndUpdate = async (id, updates) => ({ _id: id, userId, propertyId, ...updates });
    Review.calculateAverageRating = async () => {
      recalculated = true;
      return { averageRating: 5, reviewCount: 1 };
    };

    const app = createTestApp({ _id: userId, role: 'seeker' });
    const res = await request(app)
      .patch(`/api/reviews/${reviewId}`)
      .send({ rating: 5, comment: 'Updated: actually amazing!' });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.rating, 5);
    assert.equal(recalculated, true);
  });

  test('PATCH /api/reviews/:reviewId should return 403 for non-owner', async () => {
    const reviewId = oid();
    Review.findById = async () => ({ _id: reviewId, userId: oid(), propertyId: oid() });

    const app = createTestApp({ _id: oid(), role: 'seeker' });
    const res = await request(app)
      .patch(`/api/reviews/${reviewId}`)
      .send({ rating: 1 });

    assert.equal(res.status, 403);
  });

  test('DELETE /api/reviews/:reviewId should allow admin to delete review and recalculate', async () => {
    const reviewId = oid();
    const propertyId = oid();
    let recalculated = false;

    Review.findById = async () => ({ _id: reviewId, userId: oid(), propertyId });
    Review.findByIdAndDelete = async () => ({ _id: reviewId });
    Review.calculateAverageRating = async () => {
      recalculated = true;
      return { averageRating: 0, reviewCount: 0 };
    };

    const app = createTestApp({ _id: oid(), role: 'admin' });
    const res = await request(app).delete(`/api/reviews/${reviewId}`);

    assert.equal(res.status, 200);
    assert.equal(recalculated, true);
  });
});
