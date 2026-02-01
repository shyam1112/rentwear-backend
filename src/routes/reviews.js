import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createReview, createReviewSchema,
  getReviewsForUser, getReviewsForListing,
} from '../controllers/reviewController.js';

const router = Router();

router.post('/', authenticate, validate(createReviewSchema), createReview);
router.get('/user/:id', getReviewsForUser);
router.get('/listing/:id', getReviewsForListing);

export default router;
