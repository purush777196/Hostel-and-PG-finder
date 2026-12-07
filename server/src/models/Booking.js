import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    seekerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seeker ID is required'],
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner ID is required'],
    },
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Property ID is required'],
    },
    requestType: {
      type: String,
      enum: {
        values: ['visit', 'booking'],
        message: 'Request type must be either visit or booking',
      },
      required: [true, 'Request type is required'],
    },
    sharingType: {
      type: Number,
      enum: {
        values: [1, 2, 3],
        message: 'Sharing type must be 1, 2, or 3',
      },
    },
    preferredDate: {
      type: Date,
      required: [true, 'Preferred date is required'],
      validate: {
        validator(value) {
          if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
            return false;
          }
          const startOfToday = new Date();
          startOfToday.setHours(0, 0, 0, 0);
          return value >= startOfToday;
        },
        message: 'Preferred date must be a valid date and cannot be in the past',
      },
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'confirmed', 'rejected', 'cancelled'],
        message: 'Invalid booking status',
      },
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ seekerId: 1, status: 1 });
bookingSchema.index({ ownerId: 1, status: 1 });
bookingSchema.index({ propertyId: 1, preferredDate: 1 });

const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;
