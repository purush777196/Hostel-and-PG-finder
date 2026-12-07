import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Property ID is required'],
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
    },
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      trim: true,
      minlength: [5, 'Comment must be at least 5 characters long'],
      maxlength: [1000, 'Comment cannot exceed 1000 characters'],
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate reviews from the same user for the same property
reviewSchema.index({ userId: 1, propertyId: 1 }, { unique: true });

/**
 * Recalculate averageRating and reviewCount on the associated Property document.
 * Safely skips if the Property model is not registered yet (isolated development).
 */
reviewSchema.statics.calculateAverageRating = async function (propertyId) {
  const Property = mongoose.models.Property;
  if (!Property || !propertyId) {
    return null;
  }

  const stats = await this.aggregate([
    { $match: { propertyId } },
    {
      $group: {
        _id: '$propertyId',
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Property.findByIdAndUpdate(propertyId, {
      averageRating: Math.round(stats[0].averageRating * 10) / 10,
      reviewCount: stats[0].reviewCount,
    });
  } else {
    await Property.findByIdAndUpdate(propertyId, {
      averageRating: 0,
      reviewCount: 0,
    });
  }

  return stats[0] || { averageRating: 0, reviewCount: 0 };
};

reviewSchema.post('save', async function () {
  await this.constructor.calculateAverageRating(this.propertyId);
});

reviewSchema.post('findOneAndUpdate', async function (doc) {
  if (doc) {
    await doc.constructor.calculateAverageRating(doc.propertyId);
  }
});

reviewSchema.post('findOneAndDelete', async function (doc) {
  if (doc) {
    await doc.constructor.calculateAverageRating(doc.propertyId);
  }
});

reviewSchema.post('deleteOne', { document: true, query: false }, async function () {
  await this.constructor.calculateAverageRating(this.propertyId);
});

const Review = mongoose.model('Review', reviewSchema);

export default Review;
