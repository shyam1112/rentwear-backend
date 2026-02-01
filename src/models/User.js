import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true, unique: true },
  passwordHash: String,
  avatar: String,
  address: {
    line1: String,
    line2: String,
    city: String,
    state: String,
    pincode: String,
    coordinates: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] },
    },
  },
  idVerification: {
    docType: { type: String, enum: ['aadhaar', 'pan', 'driving_license'] },
    documentUrl: String,
    status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
    verifiedAt: Date,
  },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  rating: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 },
  },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

userSchema.index({ 'address.coordinates': '2dsphere' });

// Never return phone in JSON by default
userSchema.methods.toPublicJSON = function () {
  return {
    _id: this._id,
    name: this.name,
    avatar: this.avatar,
    city: this.address?.city,
    rating: this.rating,
    isVerified: this.idVerification?.status === 'verified',
    createdAt: this.createdAt,
  };
};

export default mongoose.model('User', userSchema);
