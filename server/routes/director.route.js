// routes/director.routes.js
import express from 'express';
import {
  getDirectors,
  getDirector,
  createDirector,
  updateDirector,
  deleteDirector,
  recordDirectorRepayment,
  deleteDirectorRepayment
} from '../controllers/director.controller.js';
import { auth, adminAuth } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication and admin privileges
router.use(auth);
router.use(adminAuth);

// Main CRUD routes
router.get('/', getDirectors);
router.post('/', createDirector);
router.get('/:id', getDirector);
router.put('/:id', updateDirector);
router.delete('/:id', deleteDirector);

// What the college pays them. What they put in is recorded as income.
router.post('/:id/repayment', recordDirectorRepayment);
router.delete('/:id/repayment/:repaymentId', deleteDirectorRepayment);

export default router;