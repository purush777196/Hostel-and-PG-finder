import mongoose from 'mongoose';

const housekeepingSchema = new mongoose.Schema(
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
    scheduledDate: {
      type: String,
      required: [true, 'Scheduled date is required (YYYY-MM-DD format)'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
      index: true,
    },
    slot: {
      type: String,
      enum: {
        values: ['morning', 'afternoon', 'evening'],
        message: 'Invalid cleaning slot',
      },
      required: [true, 'Cleaning slot is required'],
    },
    cleaningType: {
      type: String,
      enum: {
        values: ['regular', 'deep_clean', 'washroom_only', 'pest_control'],
        message: 'Invalid cleaning type',
      },
      default: 'regular',
    },
    status: {
      type: String,
      enum: {
        values: ['scheduled', 'in_progress', 'completed', 'cancelled', 'skipped'],
        message: 'Invalid cleaning status',
      },
      default: 'scheduled',
      index: true,
    },
    notes: { type: String, trim: true },
    completedAt: { type: Date },
    completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  {
    timestamps: true,
  }
);

housekeepingSchema.index({ tenantId: 1, status: 1 });
housekeepingSchema.index({ propertyId: 1, scheduledDate: 1, slot: 1 });
housekeepingSchema.index({ roomId: 1, scheduledDate: 1 });

export default mongoose.model('Housekeeping', housekeepingSchema);