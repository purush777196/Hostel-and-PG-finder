import mongoose from 'mongoose';

const roomInspectionSchema = new mongoose.Schema(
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
    leaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lease',
      required: [true, 'Lease ID is required'],
    },
    roomId: {
      type: String,
      required: [true, 'Room ID is required'],
      trim: true,
    },
    inspectionType: {
      type: String,
      enum: {
        values: ['move_in', 'move_out', 'routine'],
        message: 'Invalid inspection type',
      },
      required: [true, 'Inspection type is required'],
    },
    inspectedAt: {
      type: Date,
      required: [true, 'Inspection timestamp is required'],
      default: Date.now,
    },
    inspectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Inspector is required'],
    },
    items: [
      {
        name: { type: String, required: true, trim: true },
        condition: {
          type: String,
          enum: {
            values: ['good', 'fair', 'damaged', 'missing'],
            message: 'Invalid item condition',
          },
          required: [true, 'Item condition is required'],
        },
        replacementCost: { type: Number, default: 0, min: 0 },
        notes: { type: String, trim: true },
      },
    ],
    totalDamageCharge: { type: Number, default: 0, min: 0 },
    notes: { type: String, trim: true },
    acknowledgedByTenant: { type: Boolean, default: false },
    acknowledgedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

roomInspectionSchema.index({ tenantId: 1, inspectionType: 1 });
roomInspectionSchema.index({ propertyId: 1, roomId: 1, inspectionType: 1 });
roomInspectionSchema.index({ leaseId: 1, inspectionType: 1 });

export default mongoose.model('RoomInspection', roomInspectionSchema);