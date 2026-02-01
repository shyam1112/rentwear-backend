import User from '../models/User.js';
import Listing from '../models/Listing.js';
import Rental from '../models/Rental.js';
import Report from '../models/Report.js';

export async function getStats(req, res, next) {
  try {
    const [users, listings, activeRentals, reports] = await Promise.all([
      User.countDocuments(),
      Listing.countDocuments({ status: { $ne: 'removed' } }),
      Rental.countDocuments({ status: { $in: ['approved', 'active'] } }),
      Report.countDocuments({ status: 'open' }),
    ]);
    res.json({ stats: { users, listings, activeRentals, openReports: reports } });
  } catch (err) {
    next(err);
  }
}

export async function getUsers(req, res, next) {
  try {
    const { page = 1, limit = 20, q } = req.query;
    const filter = {};
    if (q) filter.$or = [
      { name: new RegExp(q, 'i') },
      { email: new RegExp(q, 'i') },
      { phone: new RegExp(q, 'i') },
    ];

    const [users, total] = await Promise.all([
      User.find(filter).select('-passwordHash')
        .skip((page - 1) * limit).limit(Number(limit))
        .sort({ createdAt: -1 }).lean(),
      User.countDocuments(filter),
    ]);
    res.json({ users, total });
  } catch (err) {
    next(err);
  }
}

export async function banUser(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: req.body.ban !== false },
      { new: true },
    );
    res.json({ user: { _id: user._id, name: user.name, isActive: user.isActive } });
  } catch (err) {
    next(err);
  }
}

export async function getReports(req, res, next) {
  try {
    const reports = await Report.find({ status: req.query.status || 'open' })
      .populate('reporter', 'name')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ reports });
  } catch (err) {
    next(err);
  }
}

export async function resolveReport(req, res, next) {
  try {
    const report = await Report.findByIdAndUpdate(req.params.id, {
      status: 'resolved',
      adminNote: req.body.note,
    }, { new: true });
    res.json({ report });
  } catch (err) {
    next(err);
  }
}

export async function verifyId(req, res, next) {
  try {
    const { action } = req.body; // "approve" or "reject"
    const update = {
      'idVerification.status': action === 'approve' ? 'verified' : 'rejected',
    };
    if (action === 'approve') update['idVerification.verifiedAt'] = new Date();

    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true });
    res.json({ user: user.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}
