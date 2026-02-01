import mongoose from 'mongoose';

const otpSchema = new mongoose.Schema({
  target: { type: String, required: true }, // phone or email
  code: { type: String, required: true },   // hashed
  purpose: { type: String, enum: ['login', 'verify_phone', 'verify_email'], default: 'login' },
  attempts: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, index: { expires: 0 } }, // TTL
});

export default mongoose.model('Otp', otpSchema);
