// routes/public.route.js
import express from 'express';
import { checkCertificate, getPublicCourses } from '../controllers/public.controller.js';

const router = express.Router();

router.get('/courses', getPublicCourses);
router.get('/certificates/:number', checkCertificate);

export default router;
