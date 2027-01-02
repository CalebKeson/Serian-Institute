// routes/analytics.route.js

import express from 'express';
import { trackPageView, trackConversion, getReport } from '../controllers/analytics.controller.js';
import { auth, adminAuth } from '../middleware/auth.js';

const router = express.Router();

// Sent from the website without signing in
router.post('/track', trackPageView);
router.post('/convert', trackConversion);

router.get('/report', auth, adminAuth, getReport);

export default router;
