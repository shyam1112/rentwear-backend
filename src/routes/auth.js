import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import {
  sendOtp, sendOtpSchema,
  verifyOtp, verifyOtpSchema,
  completeProfile, registerSchema,
  devLogin, devLoginSchema,
} from '../controllers/authController.js';

const router = Router();

// DEV/TEST: skip OTP entirely — just provide phone to login/register
router.post('/dev-login', validate(devLoginSchema), devLogin);

router.post('/send-otp', validate(sendOtpSchema), sendOtp);
router.post('/verify-otp', validate(verifyOtpSchema), verifyOtp);
router.put('/complete-profile', authenticate, validate(registerSchema), completeProfile);

export default router;
