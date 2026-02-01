import mongoose from 'mongoose';

const rentalSchema = new mongoose.Schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
  renter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  period: {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    days: Number,
  },
  pricing: {
    rentalAmount: Number,
    securityDeposit: Number,
    platformFee: Number,
    total: Number,
  },
  status: {
    type: String,
    enum: ['requested', 'approved', 'active', 'returned', 'completed', 'cancelled', 'disputed'],
    default: 'requested',
  },
  contactRevealed: { type: Boolean, default: false },
  returnCondition: String,
  disputeReason: String,
}, { timestamps: true });

rentalSchema.index({ renter: 1 });
rentalSchema.index({ owner: 1 });
rentalSchema.index({ listing: 1 });

export default mongoose.model('Rental', rentalSchema);
