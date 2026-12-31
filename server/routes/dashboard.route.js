import express from 'express';
import { getFinancialDashboard } from '../controllers/dashboard.controller.js';
import { getOverview, getToday } from '../controllers/adminDashboard.controller.js';
import { auth, adminAuth } from '../middleware/auth.js';

const router = express.Router();

router.use(auth);
router.get('/financial', adminAuth, getFinancialDashboard);
router.get('/today', adminAuth, getToday);
router.get('/overview', adminAuth, getOverview);

export default router;