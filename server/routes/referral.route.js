// routes/referral.route.js

import express from 'express';
import {
  getReferrers,
  getReferrer,
  createReferrer,
  updateReferrer,
  deleteReferrer,
  recordBonusPayment,
  removeBonusPayment,
  getReferralStats
} from '../controllers/referral.controller.js';
import { auth, adminAuth } from '../middleware/auth.js';

const router = express.Router();

router.use(auth, adminAuth);

router.get('/stats', getReferralStats);
router.route('/').get(getReferrers).post(createReferrer);
router.route('/:id').get(getReferrer).put(updateReferrer).delete(deleteReferrer);
router.post('/:id/bonus', recordBonusPayment);
router.delete('/:id/bonus/:paymentId', removeBonusPayment);

export default router;
