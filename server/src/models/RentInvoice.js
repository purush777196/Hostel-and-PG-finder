import mongoose from 'mongoose';

const rentInvoiceSchema = new mongoose.Schema(
  {
    leaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lease',
      required: [true, 'Lease ID is required'],
      index: true,
    },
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
    billingMonth: {
      type: String,
      required: [true, 'Billing month is required (YYYY-MM format)'],
      match: [/^\d{4}-\d{2}$/, 'Billing month must be in YYYY-MM format'],
      index: true,
    },
    baseRent: {
      type: Number,
      required: [true, 'Base rent is required'],
      min: [0, 'Base rent cannot be negative'],
    },
    foodCharges: {
      type: Number,
      default: 0,
      min: [0, 'Food charges cannot be negative'],
    },
    electricityCharges: {
      type: Number,
      default: 0,
      min: [0, 'Electricity charges cannot be negative'],
    },
    waterCharges: {
      type: Number,
      default: 0,
      min: [0, 'Water charges cannot be negative'],
    },
    wifiCharges: {
      type: Number,
      default: 0,
      min: [0, 'Wi-Fi charges cannot be negative'],
    },
    lateFee: {
      type: Number,
      default: 0,
      min: [0, 'Late fee cannot be negative'],
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative'],
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: [0, 'Amount paid cannot be negative'],
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'paid', 'overdue', 'partially_paid'],
        message: 'Invalid invoice status',
      },
      default: 'pending',
      index: true,
    },
    payments: [
      {
        amount: { type: Number, required: true, min: 0 },
        paidAt: { type: Date, default: Date.now },
        method: { type: String, enum: ['cash', 'upi', 'card', 'bank_transfer', 'other'], default: 'other' },
        reference: { type: String, trim: true },
        notes: { type: String, trim: true },
      },
    ],
    utilitySplitDetails: {
      electricity: {
        previousReading: { type: Number },
        currentReading: { type: Number },
        ratePerUnit: { type: Number },
        totalBill: { type: Number },
        tenantShare: { type: Number },
      },
      water: {
        previousReading: { type: Number },
        currentReading: { type: Number },
        ratePerUnit: { type: Number },
        totalBill: { type: Number },
        tenantShare: { type: Number },
      },
      wifi: {
        dataUsedGb: { type: Number },
        totalQuotaGb: { type: Number },
        tenantShare: { type: Number },
      },
    },
    notes: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

rentInvoiceSchema.index({ leaseId: 1, billingMonth: 1 }, { unique: true });
rentInvoiceSchema.index({ tenantId: 1, status: 1 });
rentInvoiceSchema.index({ propertyId: 1, billingMonth: 1 });

export default mongoose.model('RentInvoice', rentInvoiceSchema);