import { z } from 'zod';
import Review from '../models/Review.js';
import Rental from '../models/Rental.js';
import User from '../models/User.js';
import { badRequest, notFound, forbidden } from '../utils/errors.js';

export const createReviewSchema = z.object({
  rentalId: z.string(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

export async function createReview(req, res, next) {
  try {
    const { rentalId, rating, comment } = req.body;
    const userId = req.user._id.toString();

    const rental = await Rental.findById(rentalId);
    if (!rental) throw notFound('Rental');
    if (rental.status !== 'completed') throw badRequest('Can only review completed rentals');

    const isRenter = rental.renter.toString() === userId;
    const isOwner = rental.owner.toString() === userId;
    if (!isRenter && !isOwner) throw forbidden();

    const type = isRenter ? 'renter_to_owner' : 'owner_to_renter';
    const reviewee = isRenter ? rental.owner : rental.renter;

    // Check duplicate
    const existing = await Review.findOne({ rental: rentalId, reviewer: userId });
    if (existing) throw badRequest('You already reviewed this rental');

    const review = await Review.create({
      rental: rentalId,
      reviewer: userId,
      reviewee,
      listing: rental.listing,
      rating,
      comment,
      type,
    });

    // Update reviewee's average rating
    const stats = await Review.aggregate([
      { $match: { reviewee } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    if (stats.length) {
      await User.updateOne({ _id: reviewee }, {
        'rating.average': Math.round(stats[0].avg * 10) / 10,
        'rating.count': stats[0].count,
      });
    }

    res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
}

export async function getReviewsForUser(req, res, next) {
  try {
    const reviews = await Review.find({ reviewee: req.params.id })
      .populate('reviewer', 'name avatar')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
}

export async function getReviewsForListing(req, res, next) {
  try {
    const reviews = await Review.find({ listing: req.params.id })
      .populate('reviewer', 'name avatar')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
}
