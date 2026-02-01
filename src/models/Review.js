import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
  rental: { type: mongoose.Schema.Types.ObjectId, ref: 'Rental', required: true },
  reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reviewee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing' },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, trim: true, maxlength: 1000 },
  type: { type: String, enum: ['renter_to_owner', 'owner_to_renter'], required: true },
}, { timestamps: true });

reviewSchema.index({ reviewee: 1 });
reviewSchema.index({ listing: 1 });
reviewSchema.index({ rental: 1, reviewer: 1 }, { unique: true }); // one review per rental per user

export default mongoose.model('Review', reviewSchema);
