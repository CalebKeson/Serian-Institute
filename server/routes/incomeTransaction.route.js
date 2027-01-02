// routes/incomeTransaction.routes.js
import express from 'express';
import {
  getIncomeTransactions,
  getIncomeTransaction,
  createIncomeTransaction,
  updateIncomeTransaction,
  deleteIncomeTransaction,
  getIncomeStats
} from '../controllers/incomeTransaction.controller.js';
import { auth, adminAuth } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication and admin privileges
router.use(auth);
router.use(adminAuth);

// Stats and summary routes (must come before /:id routes)
router.get('/stats', getIncomeStats);

// Main CRUD routes
router.get('/', getIncomeTransactions);
router.post('/', createIncomeTransaction);
router.get('/:id', getIncomeTransaction);
router.put('/:id', updateIncomeTransaction);
router.delete('/:id', deleteIncomeTransaction);

export default router;