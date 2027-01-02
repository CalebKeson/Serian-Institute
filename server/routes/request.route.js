// routes/request.route.js

import express from 'express';
import {
  createRequest,
  getAllRequests,
  getRequest,
  updateRequest,
  deleteRequest,
  addNote,
  getRequestStats,
  getStaffMembers,
  assignRequest,
  getTodayRequestCount,
  submitEnquiry,
  convertEnquiryToVisit
} from '../controllers/request.controller.js';
import { auth, adminAuth, receptionistAuth } from '../middleware/auth.js';

const router = express.Router();

// Sent from the website without signing in
router.post('/enquiry', submitEnquiry);

router.use(auth);

router.route('/')
  .get(getAllRequests)
  .post(receptionistAuth, createRequest);

// Fixed addresses come before /:id, which would otherwise catch them
router.get('/stats', getRequestStats);
router.get('/today-count', getTodayRequestCount);
router.get('/staff', adminAuth, getStaffMembers);

router.route('/:id')
  .get(getRequest)
  .put(updateRequest)
  .delete(adminAuth, deleteRequest);
router.post('/:id/notes', addNote);
router.post('/:id/assign', adminAuth, assignRequest);
router.post('/:id/convert-to-visit', receptionistAuth, convertEnquiryToVisit);

export default router;
