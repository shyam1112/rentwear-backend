import { z } from 'zod';
import Rental from '../models/Rental.js';
import Listing from '../models/Listing.js';
import User from '../models/User.js';
import { notFound, forbidden, badRequest } from '../utils/errors.js';

export const createRentalSchema = z.object({
  listingId: z.string(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
});

export async function requestRental(req, res, next) {
  try {
    const { listingId, startDate, endDate } = req.body;
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end <= start) throw badRequest('End date must be after start date');

    const listing = await Listing.findById(listingId);
    if (!listing || listing.status !== 'active') throw notFound('Listing');
    if (listing.owner.toString() === req.user._id.toString()) {
      throw badRequest('Cannot rent your own listing');
    }

    // Check for overlapping rentals
    const overlap = await Rental.findOne({
      listing: listingId,
      status: { $in: ['requested', 'approved', 'active'] },
      'period.startDate': { $lt: end },
      'period.endDate': { $gt: start },
    });
    if (overlap) throw badRequest('This item is not available for the selected dates');

    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    const rentalAmount = days * listing.pricing.perDay;
    const platformFee = Math.round(rentalAmount * 0.1); // 10% platform fee

    const rental = await Rental.create({
      listing: listingId,
      renter: req.user._id,
      owner: listing.owner,
      period: { startDate: start, endDate: end, days },
      pricing: {
        rentalAmount,
        securityDeposit: listing.pricing.securityDeposit,
        platformFee,
        total: rentalAmount + listing.pricing.securityDeposit + platformFee,
      },
    });

    // Increment inquiry count
    Listing.updateOne({ _id: listingId }, { $inc: { 'stats.inquiries': 1 } }).exec();

    res.status(201).json({ rental });
  } catch (err) {
    next(err);
  }
}

export async function approveRental(req, res, next) {
  try {
    const rental = await Rental.findById(req.params.id);
    if (!rental) throw notFound('Rental');
    if (rental.owner.toString() !== req.user._id.toString()) throw forbidden();
    if (rental.status !== 'requested') throw badRequest('Can only approve pending requests');

    rental.status = 'approved';
    rental.contactRevealed = true;
    await rental.save();

    res.json({ rental });
  } catch (err) {
    next(err);
  }
}

export async function rejectRental(req, res, next) {
  try {
    const rental = await Rental.findById(req.params.id);
    if (!rental) throw notFound('Rental');
    if (rental.owner.toString() !== req.user._id.toString()) throw forbidden();
    if (rental.status !== 'requested') throw badRequest('Can only reject pending requests');

    rental.status = 'cancelled';
    await rental.save();

    res.json({ rental });
  } catch (err) {
    next(err);
  }
}

// Reveal owner's contact info — ONLY when rental is approved and requester is the renter
export async function getContact(req, res, next) {
  try {
    const rental = await Rental.findById(req.params.id);
    if (!rental) throw notFound('Rental');
    if (rental.renter.toString() !== req.user._id.toString()) {
      throw forbidden('Only the renter can view contact details');
    }
    if (!['approved', 'active'].includes(rental.status)) {
      throw forbidden('Contact is only available after the owner approves your request');
    }

    const owner = await User.findById(rental.owner).select('name phone email address.city');
    res.json({ contact: { name: owner.name, phone: owner.phone, city: owner.address?.city } });
  } catch (err) {
    next(err);
  }
}

export async function getMyRentals(req, res, next) {
  try {
    const rentals = await Rental.find({ renter: req.user._id })
      .populate('listing', 'title images pricing category')
      .populate('owner', 'name avatar')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ rentals });
  } catch (err) {
    next(err);
  }
}

export async function getIncomingRequests(req, res, next) {
  try {
    const rentals = await Rental.find({ owner: req.user._id })
      .populate('listing', 'title images')
      .populate('renter', 'name avatar rating')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ rentals });
  } catch (err) {
    next(err);
  }
}

export async function markReturned(req, res, next) {
  try {
    const rental = await Rental.findById(req.params.id);
    if (!rental) throw notFound('Rental');
    if (rental.renter.toString() !== req.user._id.toString()) throw forbidden();
    if (rental.status !== 'active') throw badRequest('Rental must be active');

    rental.status = 'returned';
    await rental.save();
    res.json({ rental });
  } catch (err) {
    next(err);
  }
}

export async function completeRental(req, res, next) {
  try {
    const rental = await Rental.findById(req.params.id);
    if (!rental) throw notFound('Rental');
    if (rental.owner.toString() !== req.user._id.toString()) throw forbidden();
    if (rental.status !== 'returned') throw badRequest('Rental must be in returned state');

    rental.status = 'completed';
    rental.returnCondition = req.body.condition || 'good';
    await rental.save();

    // Update listing stats
    Listing.updateOne({ _id: rental.listing }, { $inc: { 'stats.timesRented': 1 } }).exec();

    res.json({ rental });
  } catch (err) {
    next(err);
  }
}

export async function raiseDispute(req, res, next) {
  try {
    const rental = await Rental.findById(req.params.id);
    if (!rental) throw notFound('Rental');
    const userId = req.user._id.toString();
    if (rental.owner.toString() !== userId && rental.renter.toString() !== userId) throw forbidden();

    rental.status = 'disputed';
    rental.disputeReason = req.body.reason;
    await rental.save();
    res.json({ rental });
  } catch (err) {
    next(err);
  }
}
