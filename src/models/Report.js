import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['listing', 'user'], required: true },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
  reason: { type: String, required: true },
  description: String,
  status: { type: String, enum: ['open', 'reviewed', 'resolved'], default: 'open' },
  adminNote: String,
}, { timestamps: true });

export default mongoose.model('Report', reportSchema);
