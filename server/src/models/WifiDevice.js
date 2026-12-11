import mongoose from 'mongoose';

const wifiDeviceSchema = new mongoose.Schema(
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
    macAddress: {
      type: String,
      required: [true, 'MAC address is required'],
      uppercase: true,
      match: [/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/, 'MAC address must be in XX:XX:XX:XX:XX:XX format'],
    },
    deviceType: {
      type: String,
      enum: {
        values: ['laptop', 'smartphone', 'tablet', 'other'],
        message: 'Invalid device type',
      },
      default: 'smartphone',
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'suspended', 'revoked'],
        message: 'Invalid access status',
      },
      default: 'active',
      index: true,
    },
    registeredAt: { type: Date, default: Date.now },
    suspendedAt: { type: Date },
    suspendedReason: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

wifiDeviceSchema.index({ tenantId: 1, status: 1 });
wifiDeviceSchema.index({ propertyId: 1, status: 1 });
wifiDeviceSchema.index({ macAddress: 1 }, { unique: true });

export default mongoose.model('WifiDevice', wifiDeviceSchema);