import mongoose from 'mongoose';

const parcelSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Tenant ID is required'],
      index: true,
    },
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Property ID is required'],
      index: true,
    },
    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      trim: true,
    },
    recipientId: {
      type: String,
      required: [true, 'Recipient ID is required'],
      trim: true,
    },
    carrier: {
      type: String,
      enum: {
        values: ['amazon', 'flipkart', 'swiggy', 'zomato', 'blinkit', 'bluedart', 'delhivery', 'india_post', 'other'],
        message: 'Invalid carrier',
      },
      default: 'other',
    },
    trackingId: {
      type: String,
      trim: true,
      maxlength: [40, 'Tracking ID cannot exceed 40 characters'],
      default: '',
    },
    requiresColdStorage: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: {
        values: ['received', 'notified', 'picked_up', 'returned'],
        message: 'Invalid parcel status',
      },
      default: 'received',
      index: true,
    },
    receivedAt: {
      type: Date,
      required: [true, 'Received timestamp is required'],
      default: Date.now,
    },
    notifiedAt: { type: Date },
    pickedUpAt: { type: Date },
    pickedUpBy: { type: String, trim: true },
    returnedAt: { type: Date },
    returnReason: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

parcelSchema.index({ tenantId: 1, status: 1 });
parcelSchema.index({ propertyId: 1, status: 1 });
parcelSchema.index({ receivedAt: 1 });
parcelSchema.index({ requiresColdStorage: 1, status: 1 });

export default mongoose.model('Parcel', parcelSchema);