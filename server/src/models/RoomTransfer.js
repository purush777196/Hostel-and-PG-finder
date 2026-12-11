import mongoose from 'mongoose';

const roomTransferSchema = new mongoose.Schema(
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
    currentLeaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lease',
      required: [true, 'Current lease ID is required'],
    },
    currentRoomId: {
      type: String,
      required: [true, 'Current room ID is required'],
      trim: true,
    },
    currentBedNumber: {
      type: String,
      required: [true, 'Current bed number is required'],
      trim: true,
    },
    targetRoomId: {
      type: String,
      required: [true, 'Target room ID is required'],
      trim: true,
    },
    targetBedNumber: {
      type: String,
      trim: true,
    },
    targetSharingType: {
      type: String,
      enum: {
        values: ['1-sharing', '2-sharing', '3-sharing', '4-sharing'],
        message: 'Invalid sharing type',
      },
    },
    targetMonthlyRent: {
      type: Number,
      min: [0, 'Target monthly rent cannot be negative'],
    },
    targetSecurityDeposit: {
      type: Number,
      default: 0,
      min: [0, 'Target security deposit cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'approved', 'rejected', 'completed', 'cancelled'],
        message: 'Invalid transfer status',
      },
      default: 'pending',
      index: true,
    },
    reason: { type: String, trim: true },
    proratedRentAdjustment: {
      daysCharged: { type: Number, default: 0 },
      monthlyDifference: { type: Number, default: 0 },
      adjustmentAmount: { type: Number, default: 0 },
      adjustmentType: { type: String, enum: ['upgrade_charge', 'downgrade_credit', 'no_change'], default: 'no_change' },
    },
    depositAdjustment: {
      currentDeposit: { type: Number, default: 0 },
      targetDeposit: { type: Number, default: 0 },
      depositDelta: { type: Number, default: 0 },
      additionalDepositRequired: { type: Number, default: 0 },
      depositRefundDue: { type: Number, default: 0 },
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    reviewNotes: { type: String, trim: true },
    effectiveDate: { type: Date },
  },
  {
    timestamps: true,
  }
);

roomTransferSchema.index({ tenantId: 1, status: 1 });
roomTransferSchema.index({ propertyId: 1, status: 1 });
roomTransferSchema.index({ currentLeaseId: 1 });

export default mongoose.model('RoomTransfer', roomTransferSchema);