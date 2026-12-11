import mongoose from 'mongoose';

const laundrySlotSchema = new mongoose.Schema(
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
    machineId: {
      type: String,
      required: [true, 'Machine ID is required'],
      trim: true,
    },
    bookingDate: {
      type: String,
      required: [true, 'Booking date is required (YYYY-MM-DD format)'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
      index: true,
    },
    slot: {
      type: String,
      enum: {
        values: ['morning', 'afternoon', 'evening', 'night'],
        message: 'Invalid laundry slot',
      },
      required: [true, 'Laundry slot is required'],
    },
    status: {
      type: String,
      enum: {
        values: ['booked', 'completed', 'cancelled', 'no_show'],
        message: 'Invalid booking status',
      },
      default: 'booked',
      index: true,
    },
    startedAt: { type: Date },
    completedAt: { type: Date },
    notes: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

laundrySlotSchema.index({ tenantId: 1, bookingDate: 1, slot: 1 });
laundrySlotSchema.index({ propertyId: 1, machineId: 1, bookingDate: 1, slot: 1 }, { unique: true });

export default mongoose.model('LaundrySlot', laundrySlotSchema);