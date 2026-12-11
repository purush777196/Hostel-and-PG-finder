import mongoose from 'mongoose';

const nightRollCallSchema = new mongoose.Schema(
  {
    propertyId: {
      type: String,
      required: true,
      index: true,
    },
    tenantId: {
      type: String,
      required: true,
      index: true,
    },
    roomNumber: {
      type: String,
      required: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['present', 'absent', 'on_outpass', 'late_return'],
      required: true,
      default: 'present',
      index: true,
    },
    checkedInAt: {
      type: Date,
    },
    checkedOutAt: {
      type: Date,
    },
    outpassId: {
      type: String,
      default: null,
    },
    notes: {
      type: String,
      default: '',
    },
    recordedBy: {
      type: String,
      default: 'system',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

nightRollCallSchema.index({ propertyId: 1, date: 1 });
nightRollCallSchema.index({ tenantId: 1, date: 1 });
nightRollCallSchema.index({ propertyId: 1, status: 1, date: 1 });

export default mongoose.model('NightRollCall', nightRollCallSchema);