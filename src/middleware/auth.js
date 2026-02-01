import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { unauthorized } from '../utils/errors.js';

export async function authenticate(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) throw unauthorized('No token provided');

    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.userId).lean();
    if (!user || !user.isActive) throw unauthorized('Invalid token');

    req.user = user;
    next();
  } catch (err) {
    next(err.statusCode ? err : unauthorized('Invalid token'));
  }
}

export function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return next(unauthorized('Admin access required'));
  }
  next();
}

// Optional auth — sets req.user if token present, but doesn't block
export async function optionalAuth(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token) {
      const decoded = jwt.verify(token, env.JWT_SECRET);
      req.user = await User.findById(decoded.userId).lean();
    }
  } catch { /* ignore */ }
  next();
}
