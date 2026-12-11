import mongoose from 'mongoose';

const messAttendanceSchema = new mongoose.Schema(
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
    mealDate: {
      type: String,
      required: [true, 'Meal date is required (YYYY-MM-DD format)'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
      index: true,
    },
    mealSlot: {
      type: String,
      enum: {
        values: ['breakfast', 'lunch', 'snacks', 'dinner'],
        message: 'Invalid meal slot',
      },
      required: [true, 'Meal slot is required'],
    },
    optedOut: {
      type: Boolean,
      default: false,
    },
    optedOutAt: { type: Date },
    notes: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

messAttendanceSchema.index({ tenantId: 1, mealDate: 1, mealSlot: 1 }, { unique: true });
messAttendanceSchema.index({ propertyId: 1, mealDate: 1, mealSlot: 1 });

export default mongoose.model('MessAttendance', messAttendanceSchema);