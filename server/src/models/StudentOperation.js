import mongoose from 'mongoose';

const studentOperationSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    type: { type: String, required: true, index: true },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

studentOperationSchema.index({ tenantId: 1, type: 1, createdAt: -1 });

export default mongoose.models.StudentOperation || mongoose.model('StudentOperation', studentOperationSchema);
