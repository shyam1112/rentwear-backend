import { Router } from 'express';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import {
  createListing, getListings, getListing,
  updateListing, deleteListing, getMyListings,
} from '../controllers/listingController.js';

const router = Router();

router.post('/', authenticate, upload.array('images', 8), createListing);
router.get('/', optionalAuth, getListings);
router.get('/me', authenticate, getMyListings);
router.get('/:id', optionalAuth, getListing);
router.put('/:id', authenticate, updateListing);
router.delete('/:id', authenticate, deleteListing);

export default router;
