// controllers/expenseCategory.controller.js
import Expense from '../models/expense.model.js';
import ExpenseCategory from '../models/expenseCategory.model.js';
import { getBudgetReport } from '../services/budgetService.js';
import { errorHandler } from '../utils/error.js';
import { handle } from '../utils/handle.js';
import { contains, getMonth, isDay } from '../utils/money.js';

const FIELDS = [
  'name', 'parentCategory', 'description', 'isActive',
  'budgetType', 'budgetPeriod', 'budgetAmount', 'budgetStartMonth', 'budgetEndMonth', 'oneTimeBudgets'
];

// @desc    Every category in order, with its budget and spending for a year
// @route   GET /api/expense-categories?year
// @access  Private (Admin only)
export const getExpenseCategories = handle(async (req, res) => {
  const year = /^\d{4}$/.test(req.query.year) ? req.query.year : getMonth(new Date()).slice(0, 4);
  const { rows, totals } = await getBudgetReport(`${year}-01`, `${year}-12`);
  res.json({ success: true, data: rows, totals, year });
});

const read = async (body, category) => {
  const details = Object.fromEntries(FIELDS.filter(field => body[field] !== undefined).map(field => [field, body[field]]));
  const { name, parentCategory, budgetStartMonth: first, budgetEndMonth: last, oneTimeBudgets = [] } = details;
  if (name !== undefined) {
    if (!name.trim()) throw errorHandler(400, 'Enter a name');
    const same = { $regex: `^${contains(name).$regex}$`, $options: 'i' };
    if (await ExpenseCategory.exists({ name: same, _id: { $ne: category?._id } })) throw errorHandler(400, 'There is already a category with this name');
  }
  if (first && last && first > last) throw errorHandler(400, 'The budget ends before it starts');
  if (oneTimeBudgets.some(item => !item.description?.trim() || !(item.amount > 0) || !isDay(String(item.date).slice(0, 10)))) {
    throw errorHandler(400, 'Each planned item needs a description, an amount and a date');
  }

  details.parentCategory = parentCategory || (parentCategory === undefined ? category?.parentCategory : null);
  for (let id = details.parentCategory; id;) {
    if (category && String(id) === String(category._id)) throw errorHandler(400, 'A category cannot be under itself');
    const parent = await ExpenseCategory.findById(id).select('parentCategory');
    if (!parent) throw errorHandler(400, 'The category it is under no longer exists');
    id = parent.parentCategory;
  }
  return details;
};

const findOne = async (id) => {
  const category = await ExpenseCategory.findById(id);
  if (!category) throw errorHandler(404, 'Category not found');
  return category;
};

// @route   POST /api/expense-categories
// @access  Private (Admin only)
export const createExpenseCategory = handle(async (req, res) => {
  const category = await ExpenseCategory.create({ ...await read(req.body), createdBy: req.user._id });
  res.status(201).json({ success: true, data: category, message: 'Category added' });
});

// @route   PUT /api/expense-categories/:id
// @access  Private (Admin only)
export const updateExpenseCategory = handle(async (req, res) => {
  const category = await findOne(req.params.id);
  await category.set(await read(req.body, category)).save();
  res.json({ success: true, data: category, message: 'Category updated' });
});

// @route   DELETE /api/expense-categories/:id
// @access  Private (Admin only)
export const deleteExpenseCategory = handle(async (req, res) => {
  const category = await findOne(req.params.id);
  if (await ExpenseCategory.exists({ parentCategory: category._id })) throw errorHandler(400, 'Other categories are under this one. Move or delete them first.');
  if (await Expense.exists({ 'items.category': category._id })) throw errorHandler(400, 'There are expenses in this category. Switch it off instead.');
  await category.deleteOne();
  res.json({ success: true, message: 'Category deleted' });
});
