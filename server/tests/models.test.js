import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Booking from '../src/models/Booking.js';
import Review from '../src/models/Review.js';

const validObjectId = () => new mongoose.Types.ObjectId();

describe('Booking Model Validation', () => {
  test('should validate a valid booking document', () => {
    const booking = new Booking({
      seekerId: validObjectId(),
      ownerId: validObjectId(),
      propertyId: validObjectId(),
      requestType: 'booking',
      sharingType: 2,
      preferredDate: new Date(Date.now() + 86400000),
    });

    const err = booking.validateSync();
    assert.equal(err, undefined);
    assert.equal(booking.status, 'pending');
  });

  test('should reject invalid booking requestType', () => {
    const booking = new Booking({
      seekerId: validObjectId(),
      ownerId: validObjectId(),
      propertyId: validObjectId(),
      requestType: 'invalid_type',
      preferredDate: new Date(Date.now() + 86400000),
    });

    const err = booking.validateSync();
    assert.ok(err);
    assert.ok(err.errors.requestType);
  });

  test('should reject invalid sharingType', () => {
    const booking = new Booking({
      seekerId: validObjectId(),
      ownerId: validObjectId(),
      propertyId: validObjectId(),
      requestType: 'booking',
      sharingType: 4,
      preferredDate: new Date(Date.now() + 86400000),
    });

    const err = booking.validateSync();
    assert.ok(err);
    assert.ok(err.errors.sharingType);
  });

  test('should require seekerId, ownerId, propertyId, requestType, and preferredDate', () => {
    const booking = new Booking({});
    const err = booking.validateSync();

    assert.ok(err);
    assert.ok(err.errors.seekerId);
    assert.ok(err.errors.ownerId);
    assert.ok(err.errors.propertyId);
    assert.ok(err.errors.requestType);
    assert.ok(err.errors.preferredDate);
  });

  test('should reject invalid status values', () => {
    const booking = new Booking({
      seekerId: validObjectId(),
      ownerId: validObjectId(),
      propertyId: validObjectId(),
      requestType: 'visit',
      preferredDate: new Date(Date.now() + 86400000),
      status: 'unknown_status',
    });

    const err = booking.validateSync();
    assert.ok(err);
    assert.ok(err.errors.status);
  });
});

describe('Review Model Validation', () => {
  test('should validate a valid review document', () => {
    const review = new Review({
      userId: validObjectId(),
      propertyId: validObjectId(),
      rating: 5,
      comment: 'Clean rooms and great Wi-Fi.',
    });

    const err = review.validateSync();
    assert.equal(err, undefined);
  });

  test('should reject rating below 1 or above 5', () => {
    const lowReview = new Review({
      userId: validObjectId(),
      propertyId: validObjectId(),
      rating: 0,
      comment: 'Too low rating.',
    });
    const highReview = new Review({
      userId: validObjectId(),
      propertyId: validObjectId(),
      rating: 6,
      comment: 'Too high rating.',
    });

    assert.ok(lowReview.validateSync().errors.rating);
    assert.ok(highReview.validateSync().errors.rating);
  });

  test('should define compound unique index on userId and propertyId for duplicate prevention', () => {
    const indexes = Review.schema.indexes();
    const uniqueIndex = indexes.find(
      ([fields, options]) =>
        fields.userId === 1 && fields.propertyId === 1 && options.unique === true
    );

    assert.ok(uniqueIndex, 'Expected unique compound index on { userId: 1, propertyId: 1 }');
  });

  test('should safely skip rating recalculation when Property model is not registered', async () => {
    const result = await Review.calculateAverageRating(validObjectId());
    assert.equal(result, null);
  });
});
