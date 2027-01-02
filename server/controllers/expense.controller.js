// controllers/expense.controller.js
// An expense goes from draft to waiting for approval, approved, then paid. It
// counts as spent once approved.

import mongoose from 'mongoose';
import Expense from '../models/expense.model.js';
import ExpenseCategory from '../models/expenseCategory.model.js';
import IncomeTransaction from '../models/incomeTransaction.model.js';
import { getExpenseFigures } from '../services/moneyService.js';
import { errorHandler } from '../utils/error.js';
import { handle, inTransaction } from '../utils/handle.js';
import { contains, dated, getPage, isDay, SPENT } from '../utils/money.js';

const SORTS = ['expenseDate', 'totalAmount', 'vendor'];
const PEOPLE = ['createdBy', 'submittedBy', 'approvedBy', 'paidBy'].map(path => ({ path, select: 'name' }));
const STEPS = { draft: 'a draft', pending: 'waiting for approval', approved: 'approved', paid: 'paid', cancelled: 'cancelled' };

// @desc    A page of expenses, newest first
// @route   GET /api/expenses?page&limit&status&category&startDate&endDate&search&sortBy&sortOrder
// @access  Private (Admin only)
export const getExpenses = handle(async (req, res) => {
  const { page, limit, status, category, startDate, endDate, search, sortBy, sortOrder } = req.query;
  const match = {
    ...(status && { status }),
    ...(category && { 'items.category': new mongoose.Types.ObjectId(category) }),
    ...dated('expenseDate', startDate, endDate),
    ...(search?.trim() && {
      $or: ['expenseNumber', 'description', 'vendor', 'items.description'].map(field => ({ [field]: contains(search) }))
    })
  };
  const field = SORTS.includes(sortBy) ? sortBy : 'expenseDate';
  const [{ rows, pagination }, [spent]] = await Promise.all([
    getPage(
      Expense, match, { page, limit, sort: { [field]: sortOrder === 'asc' ? 1 : -1, _id: -1 } },
      query => query.populate('items.category', 'name')
    ),
    Expense.aggregate([{ $match: { $and: [match, SPENT] } }, { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } }])
  ]);
  res.json({ success: true, data: rows, pagination, summary: { spent: spent?.total || 0, count: spent?.count || 0 } });
});

const findOne = async (id, session = null) => {
  const expense = await Expense.findById(id).session(session);
  if (!expense) throw errorHandler(404, 'Expense not found');
  return expense;
};

const show = async (id) => Expense.findById(id)
  .populate('items.category', 'name')
  .populate({
    path: 'fundingSources.incomeTransactionId', select: 'transactionNumber sourceType studentId directorId donorName',
    populate: [{ path: 'studentId', select: 'user', populate: { path: 'user', select: 'name' } }, { path: 'directorId', select: 'name' }]
  })
  .populate(PEOPLE);

// @desc    One expense
// @route   GET /api/expenses/:id
// @access  Private (Admin only)
export const getExpense = handle(async (req, res) => {
  await findOne(req.params.id);
  res.json({ success: true, data: await show(req.params.id) });
});

/** The parts of an expense the person fills in */
const read = async ({ vendor, description, expenseDate, paymentMethod, items, notes }, session) => {
  if (!vendor?.trim() || !description?.trim()) throw errorHandler(400, 'Say who was paid and what for');
  if (!isDay(expenseDate)) throw errorHandler(400, 'Enter the date of the expense');
  if (!items?.length) throw errorHandler(400, 'Add at least one item');
  if (items.some(item => !item.category || !item.description?.trim() || !(item.quantity > 0) || !(item.unitPrice > 0))) {
    throw errorHandler(400, 'Each item needs a category, a description, a quantity and a price');
  }
  const wanted = [...new Set(items.map(item => String(item.category)))];
  const found = await ExpenseCategory.countDocuments({ _id: { $in: wanted } }).session(session);
  if (found !== wanted.length) throw errorHandler(400, 'One of the categories no longer exists');
  return {
    vendor, description, expenseDate, notes, paymentMethod: paymentMethod || 'cash',
    items: items.map(({ category, description: name, quantity, unitPrice }) => ({
      category, description: name, quantity, unitPrice, amount: Math.round(quantity * unitPrice * 100) / 100
    }))
  };
};

const submit = (expense, user) => expense.set({ status: 'pending', submittedBy: user._id, submittedAt: new Date() });
const approve = (expense, user) => expense.set({ status: 'approved', approvedBy: user._id, approvedAt: new Date() });

const pay = (expense, user, { paymentDate, paymentMethod }) => {
  if (!isDay(paymentDate)) throw errorHandler(400, 'Enter the date it was paid');
  expense.set({ status: 'paid', paymentDate, paidBy: user._id, paidAt: new Date(), ...(paymentMethod && { paymentMethod }) });
};

// @desc    Record an expense: as a draft, sent for approval, or already paid
// @route   POST /api/expenses
// @access  Private (Admin only)
export const createExpense = handle(async (req, res) => {
  const { status = 'draft' } = req.body;
  if (!['draft', 'pending', 'paid'].includes(status)) throw errorHandler(400, 'An expense starts as a draft, for approval, or paid');
  const expense = await inTransaction(async (session) => {
    const made = new Expense({ ...await read(req.body, session), createdBy: req.user._id });
    if (status !== 'draft') submit(made, req.user);
    if (status === 'paid') {
      approve(made, req.user);
      pay(made, req.user, req.body);
    }
    return made.save({ session });
  });
  res.status(201).json({ success: true, data: expense, message: 'Expense recorded' });
});

const requireStep = (expense, steps, action) => {
  if (!steps.includes(expense.status)) throw errorHandler(400, `It is ${STEPS[expense.status]}, so it cannot be ${action}`);
};

// @desc    Correct an expense that is not approved yet
// @route   PUT /api/expenses/:id
// @access  Private (Admin only)
export const updateExpense = handle(async (req, res) => {
  const expense = await inTransaction(async (session) => {
    const found = await findOne(req.params.id, session);
    requireStep(found, ['draft', 'pending'], 'changed');
    return found.set(await read(req.body, session)).save({ session });
  });
  res.json({ success: true, data: expense, message: 'Expense updated' });
});

/** Gives back the income matched to an expense */
const releaseIncome = async (expense, session) => {
  for (const source of expense.fundingSources) {
    const income = await IncomeTransaction.findById(source.incomeTransactionId).session(session);
    if (income) {
      income.allocatedAmount = Math.max(0, income.allocatedAmount - source.amount);
      await income.save({ session });
    }
  }
  expense.fundingSources = [];
};

/** Matches income to the expense it paid for. Leaving it out is fine; matching part of it is not. */
const useIncome = async (expense, sources, session) => {
  if (!sources?.length) return;
  const total = sources.reduce((sum, source) => sum + Number(source.amount), 0);
  if (Math.abs(total - expense.totalAmount) > 0.01) {
    throw errorHandler(400, `The income chosen comes to KSh ${total.toLocaleString()}, but the expense is KSh ${expense.totalAmount.toLocaleString()}`);
  }
  for (const { incomeTransactionId, amount } of sources) {
    const income = await IncomeTransaction.findById(incomeTransactionId).session(session);
    if (!income || income.status !== 'received') throw errorHandler(400, 'One of the income records can no longer be used');
    if (!(amount > 0) || amount > income.unallocatedAmount) {
      throw errorHandler(400, `Only KSh ${income.unallocatedAmount.toLocaleString()} is left of ${income.transactionNumber}`);
    }
    income.allocatedAmount += Number(amount);
    await income.save({ session });
    expense.fundingSources.push({ incomeTransactionId, sourceType: income.sourceType, amount });
  }
};

/** Moves an expense from one step to another */
const step = (from, action, change, message) => handle(async (req, res) => {
  await inTransaction(async (session) => {
    const expense = await findOne(req.params.id, session);
    requireStep(expense, from, action);
    await change(expense, req, session);
    await expense.save({ session });
  });
  res.json({ success: true, data: await show(req.params.id), message });
});

// @route   POST /api/expenses/:id/submit
export const submitForApproval = step(['draft'], 'sent for approval', (expense, req) => submit(expense, req.user), 'Sent for approval');

// @route   POST /api/expenses/:id/approve
export const approveExpense = step(['pending'], 'approved', (expense, req) => approve(expense, req.user), 'Expense approved');

// @desc    Send an unpaid expense back to be changed
// @route   POST /api/expenses/:id/return
export const returnToDraft = step(['pending', 'approved'], 'sent back', (expense) => {
  expense.set({ status: 'draft', submittedBy: undefined, submittedAt: undefined, approvedBy: undefined, approvedAt: undefined });
}, 'Sent back to draft');

// @desc    Mark an approved expense as paid
// @route   POST /api/expenses/:id/pay  { paymentDate, paymentMethod, fundingSources: [{ incomeTransactionId, amount }] }
export const payExpense = step(['approved'], 'paid', async (expense, req, session) => {
  await useIncome(expense, req.body.fundingSources, session);
  pay(expense, req.user, req.body);
}, 'Expense marked as paid');

// @desc    Undo a payment recorded by mistake
// @route   POST /api/expenses/:id/undo-payment
export const undoPayment = step(['paid'], 'changed back', async (expense, req, session) => {
  await releaseIncome(expense, session);
  expense.set({ status: 'approved', paymentDate: null, paidBy: undefined, paidAt: undefined });
}, 'Payment undone');

// @desc    Delete an expense that was not paid
// @route   DELETE /api/expenses/:id
// @access  Private (Admin only)
export const deleteExpense = handle(async (req, res) => {
  const expense = await findOne(req.params.id);
  if (expense.status === 'paid') throw errorHandler(400, 'A paid expense cannot be deleted. Undo the payment first.');
  await expense.deleteOne();
  res.json({ success: true, message: 'Expense deleted' });
});

// @desc    What was spent, by category and month
// @route   GET /api/expenses/stats?startDate&endDate
// @access  Private (Admin only)
export const getExpenseStats = handle(async (req, res) => {
  const { startDate, endDate } = req.query;
  res.json({ success: true, data: await getExpenseFigures({ startDate, endDate }) });
});
