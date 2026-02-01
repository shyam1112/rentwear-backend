import mongoose from 'mongoose';

const listingSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  category: {
    type: String,
    required: true,
    enum: ['suit', 'blazer', 'saree', 'lehenga', 'sherwani', 'gown', 'kurta', 'dress', 'other'],
  },
  subcategory: String,
  images: { type: [String], validate: [arr => arr.length >= 1 && arr.length <= 8, 'Provide 1-8 images'] },
  size: { type: String, required: true },
  color: String,
  brand: String,
  condition: { type: String, enum: ['new', 'like_new', 'good', 'fair'], default: 'good' },
  pricing: {
    perDay: { type: Number, required: true, min: 0 },
    perWeek: { type: Number, min: 0 },
    securityDeposit: { type: Number, required: true, min: 0 },
  },
  availability: {
    startDate: { type: Date, required: true },
    endDate: Date,
    blockedDates: [Date],
  },
  location: {
    city: { type: String, required: true },
    state: String,
    coordinates: {
      type: { type: String, enum: ['Point'] },
      coordinates: [Number],
    },
  },
  status: { type: String, enum: ['active', 'paused', 'rented', 'removed', 'flagged'], default: 'active' },
  stats: {
    views: { type: Number, default: 0 },
    inquiries: { type: Number, default: 0 },
    timesRented: { type: Number, default: 0 },
  },
  tags: [String],
}, { timestamps: true });

listingSchema.index({ category: 1, status: 1 });
listingSchema.index({ 'location.city': 1 });
listingSchema.index({ 'location.coordinates': '2dsphere' });
listingSchema.index({ title: 'text', description: 'text', brand: 'text', tags: 'text' });

export default mongoose.model('Listing', listingSchema);
