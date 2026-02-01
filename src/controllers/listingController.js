import { z } from 'zod';
import Listing from '../models/Listing.js';
import { notFound, forbidden, badRequest } from '../utils/errors.js';
import { uploadImages } from '../services/imageService.js';

export const createListingSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().max(2000).optional(),
  category: z.enum(['suit', 'blazer', 'saree', 'lehenga', 'sherwani', 'gown', 'kurta', 'dress', 'other']),
  size: z.string(),
  color: z.string().optional(),
  brand: z.string().optional(),
  condition: z.enum(['new', 'like_new', 'good', 'fair']).optional(),
  pricePerDay: z.number().min(0),
  pricePerWeek: z.number().min(0).optional(),
  securityDeposit: z.number().min(0),
  availabilityStart: z.string().datetime(),
  availabilityEnd: z.string().datetime().optional(),
  city: z.string(),
  state: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

export async function createListing(req, res, next) {
  try {
    const data = req.body;
    if (!req.files || req.files.length === 0) throw badRequest('At least one image is required');
    const imageUrls = await uploadImages(req.files, 'listings');

    const listing = await Listing.create({
      owner: req.user._id,
      title: data.title,
      description: data.description,
      category: data.category,
      size: data.size,
      color: data.color,
      brand: data.brand,
      condition: data.condition,
      images: imageUrls,
      pricing: {
        perDay: data.pricePerDay,
        perWeek: data.pricePerWeek,
        securityDeposit: data.securityDeposit,
      },
      availability: {
        startDate: data.availabilityStart,
        endDate: data.availabilityEnd,
      },
      location: {
        city: data.city,
        state: data.state,
      },
      tags: data.tags,
    });

    res.status(201).json({ listing });
  } catch (err) {
    next(err);
  }
}

export async function getListings(req, res, next) {
  try {
    const {
      q, category, city, size, color, brand, condition,
      minPrice, maxPrice,
      sort = 'newest',
      page = 1, limit = 20,
    } = req.query;

    const filter = { status: 'active' };

    if (q) filter.$text = { $search: q };
    if (category) filter.category = category;
    if (city) filter['location.city'] = new RegExp(city, 'i');
    if (size) filter.size = size;
    if (color) filter.color = new RegExp(color, 'i');
    if (brand) filter.brand = new RegExp(brand, 'i');
    if (condition) filter.condition = condition;
    if (minPrice || maxPrice) {
      filter['pricing.perDay'] = {};
      if (minPrice) filter['pricing.perDay'].$gte = Number(minPrice);
      if (maxPrice) filter['pricing.perDay'].$lte = Number(maxPrice);
    }

    const sortMap = {
      newest: { createdAt: -1 },
      price_asc: { 'pricing.perDay': 1 },
      price_desc: { 'pricing.perDay': -1 },
    };

    const skip = (Number(page) - 1) * Number(limit);
    const [listings, total] = await Promise.all([
      Listing.find(filter)
        .sort(sortMap[sort] || sortMap.newest)
        .skip(skip)
        .limit(Number(limit))
        .populate('owner', 'name avatar rating address.city')
        .lean(),
      Listing.countDocuments(filter),
    ]);

    res.json({
      listings,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getListing(req, res, next) {
  try {
    const listing = await Listing.findById(req.params.id)
      .populate('owner', 'name avatar rating address.city idVerification.status');
    if (!listing) throw notFound('Listing');

    // Increment view count (fire-and-forget)
    Listing.updateOne({ _id: listing._id }, { $inc: { 'stats.views': 1 } }).exec();

    res.json({ listing });
  } catch (err) {
    next(err);
  }
}

export async function updateListing(req, res, next) {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) throw notFound('Listing');
    if (listing.owner.toString() !== req.user._id.toString()) throw forbidden();

    const allowed = ['title', 'description', 'category', 'size', 'color', 'brand',
      'condition', 'tags', 'status'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) listing[key] = req.body[key];
    }
    if (req.body.pricePerDay !== undefined) listing.pricing.perDay = req.body.pricePerDay;
    if (req.body.securityDeposit !== undefined) listing.pricing.securityDeposit = req.body.securityDeposit;

    await listing.save();
    res.json({ listing });
  } catch (err) {
    next(err);
  }
}

export async function deleteListing(req, res, next) {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) throw notFound('Listing');
    if (listing.owner.toString() !== req.user._id.toString()) throw forbidden();

    listing.status = 'removed';
    await listing.save();
    res.json({ message: 'Listing removed' });
  } catch (err) {
    next(err);
  }
}

export async function getMyListings(req, res, next) {
  try {
    const listings = await Listing.find({
      owner: req.user._id,
      status: { $ne: 'removed' },
    }).sort({ createdAt: -1 }).lean();

    res.json({ listings });
  } catch (err) {
    next(err);
  }
}
