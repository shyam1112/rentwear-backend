import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Otp from '../models/Otp.js';
import { badRequest, unauthorized } from '../utils/errors.js';

function generateToken(userId) {
  return jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: '7d' });
}

function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000)); // 6-digit
}

// DEV/TEST: Skip OTP entirely — just provide phone to login or register
export const devLoginSchema = z.object({
  phone: z.string().min(1, 'Phone is required'),
});

export async function devLogin(req, res, next) {
  try {
    const { phone } = req.body;

    let user = await User.findOne({ phone });
    const isNewUser = !user;

    if (!user) {
      user = await User.create({
        phone,
        name: 'New User',
        email: `${phone.replace(/\D/g, '')}@placeholder.rentwear`,
      });
    }

    const token = generateToken(user._id);

    res.json({
      token,
      user: user.toPublicJSON(),
      isNewUser,
    });
  } catch (err) {
    next(err);
  }
}

export const sendOtpSchema = z.object({
  phone: z.string().min(1, 'Phone number is required'),
});

export async function sendOtp(req, res, next) {
  try {
    const { phone } = req.body;

    // DEV/TEST: Skip OTP generation entirely, any code will work
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV] OTP skipped for ${phone} — any 6-digit code will work`);
      return res.json({ message: 'OTP sent successfully (dev: any code works)' });
    }

    // Check rate: max 5 OTPs per phone per hour
    const recentCount = await Otp.countDocuments({
      target: phone,
      expiresAt: { $gt: new Date() },
    });
    if (recentCount >= 5) throw badRequest('Too many OTP requests. Try later.');

    const code = generateOtp();
    const hashedCode = await bcrypt.hash(code, 10);

    await Otp.create({
      target: phone,
      code: hashedCode,
      purpose: 'login',
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 min
    });

    // TODO: Send via Twilio/MSG91 in production
    console.log(`[DEV] OTP for ${phone}: ${code}`);

    res.json({ message: 'OTP sent successfully' });
  } catch (err) {
    next(err);
  }
}

export const verifyOtpSchema = z.object({
  phone: z.string(),
  code: z.string().length(6),
});

export async function verifyOtp(req, res, next) {
  try {
    const { phone, code } = req.body;

    // DEV/TEST: Skip OTP verification — accept any 6-digit code
    if (process.env.NODE_ENV === 'production') {
      const otpDoc = await Otp.findOne({
        target: phone,
        purpose: 'login',
        expiresAt: { $gt: new Date() },
      }).sort({ createdAt: -1 });

      if (!otpDoc) throw unauthorized('OTP expired or not found');
      if (otpDoc.attempts >= 3) throw unauthorized('Too many failed attempts. Request a new OTP.');

      const isValid = await bcrypt.compare(code, otpDoc.code);
      if (!isValid) {
        otpDoc.attempts += 1;
        await otpDoc.save();
        throw unauthorized('Invalid OTP');
      }

      // Delete used OTP
      await Otp.deleteMany({ target: phone });
    }

    // Find or create user
    let user = await User.findOne({ phone });
    const isNewUser = !user;

    if (!user) {
      user = await User.create({
        phone,
        name: 'New User',
        email: `${phone}@placeholder.rentwear`, // placeholder until profile completion
      });
    }

    const token = generateToken(user._id);

    res.json({
      token,
      user: user.toPublicJSON(),
      isNewUser,
    });
  } catch (err) {
    next(err);
  }
}

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  address: z.object({
    line1: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    pincode: z.string().optional(),
  }).optional(),
});

export async function completeProfile(req, res, next) {
  try {
    const userId = req.user._id;
    const { name, email, address } = req.body;

    const existing = await User.findOne({ email, _id: { $ne: userId } });
    if (existing) throw badRequest('Email already in use');

    const user = await User.findByIdAndUpdate(
      userId,
      { name, email, address },
      { new: true, runValidators: true },
    );

    res.json({ user: user.toPublicJSON() });
  } catch (err) {
    next(err);
  }
}
