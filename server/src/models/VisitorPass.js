import mongoose from 'mongoose';

const visitorPassSchema = new mongoose.Schema(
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
    visitorName: {
      type: String,
      required: [true, 'Visitor name is required'],
      trim: true,
      minlength: [2, 'Visitor name must be at least 2 characters'],
      maxlength: [100, 'Visitor name cannot exceed 100 characters'],
    },
    relation: {
      type: String,
      required: [true, 'Visitor relation is required'],
      enum: {
        values: ['parent', 'sibling', 'friend', 'guardian', 'other'],
        message: 'Invalid visitor relation',
      },
    },
    phone: {
      type: String,
      required: [true, 'Visitor phone is required'],
      trim: true,
      match: [/^\d{10}$/, 'Valid 10-digit phone number is required'],
    },
    visitDate: {
      type: Date,
      required: [true, 'Visit date is required'],
      index: true,
    },
    expectedDurationHours: {
      type: Number,
      required: [true, 'Expected duration is required'],
      min: [1, 'Duration must be at least 1 hour'],
      max: [24, 'Duration cannot exceed 24 hours'],
    },
    isOvernight: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'approved', 'checked_in', 'checked_out', 'rejected', 'expired'],
        message: 'Invalid pass status',
      },
      default: 'pending',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: { type: Date },
    approvedAt: { type: Date },
    rejectionReason: { type: String, trim: true },
    checkedInAt: { type: Date },
    checkedInBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    checkedOutAt: { type: Date },
    checkedOutBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    idProofType: { type: String, trim: true },
    idProofNumber: { type: String, trim: true },
    notes: { type: String, trim: true, maxlength: [500, 'Notes cannot exceed 500 characters'] },
  },
  {
    timestamps: true,
  }
);

visitorPassSchema.index({ propertyId: 1, visitDate: -1 });
visitorPassSchema.index({ propertyId: 1, status: 1, visitDate: -1 });
visitorPassSchema.index({ tenantId: 1, visitDate: -1 });
visitorPassSchema.index({ visitDate: 1, status: 1 });

export default mongoose.model('VisitorPass', visitorPassSchema);