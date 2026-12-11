import mongoose from 'mongoose';

const leaseSchema = new mongoose.Schema(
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
    roomId: {
      type: String,
      required: [true, 'Room ID is required'],
      trim: true,
    },
    bedNumber: {
      type: String,
      required: [true, 'Bed number is required'],
      trim: true,
    },
    sharingType: {
      type: String,
      enum: {
        values: ['1-sharing', '2-sharing', '3-sharing', '4-sharing'],
        message: 'Invalid sharing type',
      },
      required: [true, 'Sharing type is required'],
    },
    monthlyRent: {
      type: Number,
      required: [true, 'Monthly rent is required'],
      min: [0, 'Monthly rent cannot be negative'],
    },
    securityDeposit: {
      type: Number,
      default: 0,
      min: [0, 'Security deposit cannot be negative'],
    },
    moveInDate: {
      type: Date,
      required: [true, 'Move-in date is required'],
    },
    lockInMonths: {
      type: Number,
      default: 3,
      min: [0, 'Lock-in months cannot be negative'],
    },
    noticePeriodDays: {
      type: Number,
      default: 30,
      min: [0, 'Notice period days cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'terminated', 'expired', 'transferred'],
        message: 'Invalid lease status',
      },
      default: 'active',
      index: true,
    },
    rentDueDay: {
      type: Number,
      default: 1,
      min: [1, 'Rent due day must be between 1 and 28'],
      max: [28, 'Rent due day must be between 1 and 28'],
    },
    utilitiesIncluded: {
      electricity: { type: Boolean, default: false },
      water: { type: Boolean, default: false },
      wifi: { type: Boolean, default: false },
    },
    addOnCharges: [
      {
        name: { type: String, required: true },
        amount: { type: Number, required: true, min: 0 },
        frequency: { type: String, enum: ['monthly', 'one_time'], default: 'monthly' },
      },
    ],
    documents: [
      {
        docType: { type: String, trim: true },
        url: { type: String, required: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    terminatedAt: { type: Date },
    terminationReason: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

leaseSchema.index({ tenantId: 1, status: 1 });
leaseSchema.index({ propertyId: 1, status: 1 });
leaseSchema.index({ roomId: 1, bedNumber: 1, status: 1 });

export default mongoose.model('Lease', leaseSchema);