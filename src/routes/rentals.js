import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  requestRental, createRentalSchema,
  approveRental, rejectRental, getContact,
  getMyRentals, getIncomingRequests,
  markReturned, completeRental, raiseDispute,
} from '../controllers/rentalController.js';

const router = Router();

router.use(authenticate); // All rental routes require auth

router.post('/', validate(createRentalSchema), requestRental);
router.get('/me', getMyRentals);
router.get('/requests', getIncomingRequests);
router.put('/:id/approve', approveRental);
router.put('/:id/reject', rejectRental);
router.put('/:id/return', markReturned);
router.put('/:id/complete', completeRental);
router.put('/:id/dispute', raiseDispute);
router.get('/:id/contact', getContact);

export default router;
