import mongoose from 'mongoose';

const sosAlertSchema = new mongoose.Schema(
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
    category: {
      type: String,
      enum: {
        values: ['medical', 'security', 'fire', 'power_hazard', 'other'],
        message: 'Invalid SOS category',
      },
      required: [true, 'SOS category is required'],
    },
    severity: {
      type: String,
      enum: {
        values: ['critical', 'high', 'medium'],
        message: 'Invalid severity level',
      },
      required: [true, 'Severity is required'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    notifyTargets: [
      {
        type: String,
        enum: ['warden', 'property_owner', 'emergency_contact', 'local_emergency_services'],
      },
    ],
    status: {
      type: String,
      enum: {
        values: ['active', 'acknowledged', 'resolved', 'false_alarm'],
        message: 'Invalid SOS status',
      },
      default: 'active',
      index: true,
    },
    triggeredAt: {
      type: Date,
      required: [true, 'Trigger timestamp is required'],
      default: Date.now,
    },
    acknowledgedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    acknowledgedAt: { type: Date },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: { type: Date },
    resolutionNotes: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

sosAlertSchema.index({ tenantId: 1, status: 1 });
sosAlertSchema.index({ propertyId: 1, status: 1 });
sosAlertSchema.index({ category: 1, severity: 1 });
sosAlertSchema.index({ triggeredAt: 1 });

export default mongoose.model('SosAlert', sosAlertSchema);