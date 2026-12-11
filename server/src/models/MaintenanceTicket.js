import mongoose from 'mongoose';

const maintenanceTicketSchema = new mongoose.Schema(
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
    title: {
      type: String,
      required: [true, 'Ticket title is required'],
      trim: true,
      minlength: [5, 'Ticket title must be at least 5 characters'],
      maxlength: [100, 'Ticket title cannot exceed 100 characters'],
    },
    category: {
      type: String,
      enum: {
        values: ['plumbing', 'electrical', 'wifi', 'cleaning', 'furniture', 'appliance', 'security', 'other'],
        message: 'Invalid maintenance category',
      },
      required: [true, 'Category is required'],
    },
    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high', 'urgent'],
        message: 'Invalid priority level',
      },
      default: 'medium',
    },
    status: {
      type: String,
      enum: {
        values: ['open', 'in_progress', 'resolved', 'closed'],
        message: 'Invalid ticket status',
      },
      default: 'open',
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    images: [
      {
        url: { type: String, required: true },
        caption: { type: String, trim: true },
      },
    ],
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    slaDeadline: { type: Date },
    isOverdue: { type: Boolean, default: false },
    hoursOverdue: { type: Number, default: 0 },
    resolutionNotes: { type: String, trim: true },
    resolvedAt: { type: Date },
    closedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

maintenanceTicketSchema.index({ tenantId: 1, status: 1 });
maintenanceTicketSchema.index({ propertyId: 1, status: 1 });
maintenanceTicketSchema.index({ category: 1, priority: 1 });

export default mongoose.model('MaintenanceTicket', maintenanceTicketSchema);