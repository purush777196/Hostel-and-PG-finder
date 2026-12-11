import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Property ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Announcement title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    content: {
      type: String,
      required: [true, 'Announcement content is required'],
      trim: true,
      minlength: [10, 'Content must be at least 10 characters'],
      maxlength: [5000, 'Content cannot exceed 5000 characters'],
    },
    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high', 'urgent'],
        message: 'Invalid priority level',
      },
      default: 'medium',
      index: true,
    },
    category: {
      type: String,
      enum: {
        values: ['general', 'maintenance', 'billing', 'event', 'policy', 'emergency', 'facility'],
        message: 'Invalid announcement category',
      },
      default: 'general',
      index: true,
    },
    targetAudience: {
      type: String,
      enum: {
        values: ['all', 'tenants', 'owners', 'staff'],
        message: 'Invalid target audience',
      },
      default: 'all',
    },
    targetTenants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Publisher ID is required'],
    },
    publishedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    expiresAt: {
      type: Date,
      index: true,
    },
    isPinned: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    attachments: [
      {
        url: { type: String, required: true },
        name: { type: String, trim: true },
        mimeType: { type: String, trim: true },
        size: { type: Number },
      },
    ],
    readBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    acknowledgmentRequired: {
      type: Boolean,
      default: false,
    },
    acknowledgedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
  }
);

announcementSchema.index({ propertyId: 1, publishedAt: -1 });
announcementSchema.index({ propertyId: 1, isActive: 1, isPinned: -1, publishedAt: -1 });
announcementSchema.index({ propertyId: 1, category: 1, publishedAt: -1 });
announcementSchema.index({ targetAudience: 1, propertyId: 1, publishedAt: -1 });
announcementSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('Announcement', announcementSchema);