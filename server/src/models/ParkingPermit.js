import mongoose from 'mongoose';

const parkingPermitSchema = new mongoose.Schema(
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
    vehicleType: {
      type: String,
      enum: {
        values: ['bicycle', 'two_wheeler', 'car'],
        message: 'Invalid vehicle type',
      },
      required: [true, 'Vehicle type is required'],
    },
    registrationNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'expired', 'revoked'],
        message: 'Invalid permit status',
      },
      default: 'active',
      index: true,
    },
    issuedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date },
    revokedAt: { type: Date },
    revokedReason: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

parkingPermitSchema.index({ tenantId: 1, status: 1 });
parkingPermitSchema.index({ propertyId: 1, vehicleType: 1, status: 1 });
parkingPermitSchema.index({ registrationNumber: 1 }, { unique: true, sparse: true });

export default mongoose.model('ParkingPermit', parkingPermitSchema);