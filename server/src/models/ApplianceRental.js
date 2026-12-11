import mongoose from 'mongoose';

const applianceRentalSchema = new mongoose.Schema(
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
    applianceType: {
      type: String,
      enum: {
        values: ['air_cooler', 'mini_fridge', 'study_desk', 'ergonomic_chair', 'mattress', 'heater'],
        message: 'Invalid appliance type',
      },
      required: [true, 'Appliance type is required'],
    },
    serialNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    monthlyFee: {
      type: Number,
      default: 0,
      min: [0, 'Monthly fee cannot be negative'],
    },
    deposit: {
      type: Number,
      default: 0,
      min: [0, 'Deposit cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'returned', 'damaged'],
        message: 'Invalid rental status',
      },
      default: 'active',
      index: true,
    },
    rentedAt: { type: Date, default: Date.now },
    returnedAt: { type: Date },
    returnCondition: { type: String, trim: true },
    damageCharge: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
  }
);

applianceRentalSchema.index({ tenantId: 1, applianceType: 1, status: 1 });
applianceRentalSchema.index({ propertyId: 1, applianceType: 1, status: 1 });
applianceRentalSchema.index({ serialNumber: 1 }, { unique: true, sparse: true });

export default mongoose.model('ApplianceRental', applianceRentalSchema);