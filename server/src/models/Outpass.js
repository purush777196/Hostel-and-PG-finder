import mongoose from 'mongoose';

const outpassSchema = new mongoose.Schema(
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
    reason: {
      type: String,
      enum: {
        values: ['home_visit', 'medical', 'academic', 'personal', 'emergency'],
        message: 'Invalid leave reason',
      },
      required: [true, 'Leave reason is required'],
    },
    departureTime: {
      type: Date,
      required: [true, 'Departure timestamp is required'],
    },
    expectedReturnTime: {
      type: Date,
      required: [true, 'Expected return timestamp is required'],
    },
    durationHours: { type: Number, default: 0 },
    guardianApproved: { type: Boolean, default: false },
    requireGuardianOverHours: { type: Number, default: 24 },
    status: {
      type: String,
      enum: {
        values: ['pending', 'approved', 'checked_out', 'returned', 'rejected', 'overdue'],
        message: 'Invalid outpass status',
      },
      default: 'pending',
      index: true,
    },
    checkedOutAt: { type: Date },
    checkedOutBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    returnedAt: { type: Date },
    returnedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    rejectionReason: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

outpassSchema.index({ tenantId: 1, status: 1 });
outpassSchema.index({ propertyId: 1, status: 1 });
outpassSchema.index({ departureTime: 1 });
outpassSchema.index({ expectedReturnTime: 1, status: 1 });

export default mongoose.model('Outpass', outpassSchema);