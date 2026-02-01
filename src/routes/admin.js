import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import {
  getStats, getUsers, banUser,
  getReports, resolveReport, verifyId,
} from '../controllers/adminController.js';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/stats', getStats);
router.get('/users', getUsers);
router.put('/users/:id/ban', banUser);
router.get('/reports', getReports);
router.put('/reports/:id', resolveReport);
router.put('/verifications/:id', verifyId);

export default router;
