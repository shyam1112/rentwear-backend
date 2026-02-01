import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import User from '../models/User.js';
import { uploadImage } from '../services/imageService.js';
import { badRequest } from '../utils/errors.js';

const router = Router();

// Get own full profile
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash');
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// Update own profile
router.put('/me', authenticate, async (req, res, next) => {
  try {
    const { name, email, address } = req.body;

    if (email) {
      const existing = await User.findOne({ email, _id: { $ne: req.user._id } });
      if (existing) throw badRequest('Email already in use');
    }

    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (address) {
      updateData['address.line1'] = address.line1 || '';
      updateData['address.line2'] = address.line2 || '';
      updateData['address.city'] = address.city || '';
      updateData['address.state'] = address.state || '';
      updateData['address.pincode'] = address.pincode || '';
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateData },
      { new: true, runValidators: true },
    ).select('-passwordHash');

    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// Upload avatar
router.put('/me/avatar', authenticate, upload.single('avatar'), async (req, res, next) => {
  try {
    if (!req.file) throw badRequest('No image provided');

    const avatarUrl = await uploadImage(req.file.buffer, req.file.mimetype, 'avatars');

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: avatarUrl },
      { new: true },
    ).select('-passwordHash');

    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// Public profile (no phone, no email)
router.get('/:id/public', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user: user.toPublicJSON() });
  } catch (err) {
    next(err);
  }
});

export default router;
