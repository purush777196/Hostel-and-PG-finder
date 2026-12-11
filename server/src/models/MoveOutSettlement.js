import mongoose from 'mongoose';

const moveOutSettlementSchema = new mongoose.Schema(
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
    leaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lease',
      required: [true, 'Lease ID is required'],
    },
    moveInDate: {
      type: Date,
      required: [true, 'Move-in date is required'],
    },
    noticeDate: {
      type: Date,
      required: [true, 'Notice date is required'],
    },
    intendedMoveOutDate: {
      type: Date,
      required: [true, 'Intended move-out date is required'],
    },
    actualMoveOutDate: { type: Date },
    minNoticeDays: {
      type: Number,
      default: 30,
      min: [0, 'Minimum notice days cannot be negative'],
    },
    lockInMonths: {
      type: Number,
      default: 3,
      min: [0, 'Lock-in months cannot be negative'],
    },
    noticeCompliance: {
      stayDurationDays: { type: Number, default: 0 },
      noticeDaysGiven: { type: Number, default: 0 },
      shortfallNoticeDays: { type: Number, default: 0 },
      isNoticeCompliant: { type: Boolean, default: false },
      isLockInViolated: { type: Boolean, default: false },
      lockInEndDate: { type: String },
    },
    depositSettlement: {
      securityDeposit: { type: Number, default: 0 },
      deductions: {
        unpaidRent: { type: Number, default: 0 },
        utilityDues: { type: Number, default: 0 },
        damageDeductions: { type: Number, default: 0 },
        noticeShortfallPenalty: { type: Number, default: 0 },
        cleaningFee: { type: Number, default: 0 },
      },
      totalDeductions: { type: Number, default: 0 },
      refundableAmount: { type: Number, default: 0 },
      additionalBalanceOwed: { type: Number, default: 0 },
      settlementStatus: {
        type: String,
        enum: {
          values: ['full_refund', 'partial_refund', 'settled_zero', 'balance_due'],
          message: 'Invalid settlement status',
        },
        default: 'settled_zero',
      },
    },
    status: {
      type: String,
      enum: {
        values: ['evaluated', 'settled', 'disputed'],
        message: 'Invalid settlement status',
      },
      default: 'evaluated',
      index: true,
    },
    evaluatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    evaluatedAt: { type: Date },
    settledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    settledAt: { type: Date },
    disputeNotes: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

moveOutSettlementSchema.index({ tenantId: 1, status: 1 });
moveOutSettlementSchema.index({ propertyId: 1, status: 1 });
moveOutSettlementSchema.index({ leaseId: 1 });

export default mongoose.model('MoveOutSettlement', moveOutSettlementSchema);