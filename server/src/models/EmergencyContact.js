import mongoose from 'mongoose';

const emergencyContactSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Tenant ID is required'],
      index: true,
      unique: true,
    },
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Property ID is required'],
      index: true,
    },
    contactName: {
      type: String,
      required: [true, 'Emergency contact name is required'],
      trim: true,
      minlength: [2, 'Contact name must be at least 2 characters'],
    },
    relation: {
      type: String,
      required: [true, 'Contact relation is required'],
      trim: true,
      minlength: [2, 'Relation must be at least 2 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Emergency phone number is required'],
      match: [/^\d{10}$/, 'Phone must be a valid 10-digit number'],
    },
    bloodGroup: {
      type: String,
      enum: {
        values: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown'],
        message: 'Invalid blood group',
      },
      default: 'unknown',
    },
    medicalNotes: {
      type: String,
      trim: true,
      maxlength: [300, 'Medical notes cannot exceed 300 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

emergencyContactSchema.index({ tenantId: 1 });

export default mongoose.model('EmergencyContact', emergencyContactSchema);