// models/ExpenseCategory.model.js
import mongoose from 'mongoose';

const oneTimeBudgetSchema = new mongoose.Schema({
  description: {
    type: String,
    required: [true, 'Description is required for one-time budget'],
    trim: true
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required for one-time budget'],
    min: [0, 'Amount cannot be negative']
  },
  date: {
    type: Date,
    required: [true, 'Date is required for one-time budget']
  },
  status: {
    type: String,
    enum: ['planned', 'actual', 'cancelled'],
    default: 'planned'
  },
  notes: {
    type: String,
    trim: true
  }
}, { _id: true });

const expenseCategorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    unique: true,
    trim: true
  },
  parentCategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ExpenseCategory',
    default: null
  },
  description: {
    type: String,
    trim: true
  },
  
  // Budget configuration
  budgetType: {
    type: String,
    enum: ['recurring', 'one-time', 'none'],
    default: 'recurring'
  },
  
  // Recurring budget fields
  budgetPeriod: {
    type: String,
    enum: ['monthly', 'quarterly', 'yearly'],
    default: 'monthly'
  },
  budgetAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  budgetStartMonth: {
    type: Number,
    min: 1,
    max: 12,
    default: 1
  },
  budgetEndMonth: {
    type: Number,
    min: 1,
    max: 12,
    default: 12
  },
  
  // One-time budgets
  oneTimeBudgets: [oneTimeBudgetSchema],
  
  // Common fields
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Indexes
// expenseCategorySchema.index({ name: 1 });
expenseCategorySchema.index({ parentCategory: 1 });
expenseCategorySchema.index({ budgetType: 1 });
expenseCategorySchema.index({ 'oneTimeBudgets.date': 1 });

const ExpenseCategory = mongoose.model('ExpenseCategory', expenseCategorySchema);

export default ExpenseCategory;