// routes/expenseCategory.routes.js
import express from 'express';
import {
  getExpenseCategories,
  createExpenseCategory,
  updateExpenseCategory,
  deleteExpenseCategory
} from '../controllers/expenseCategory.controller.js';
import { auth, adminAuth } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication and admin privileges
router.use(auth);
router.use(adminAuth);

// Main CRUD routes
router.get('/', getExpenseCategories);
router.post('/', createExpenseCategory);
router.put('/:id', updateExpenseCategory);
router.delete('/:id', deleteExpenseCategory);

export default router;