// controllers/incomeTransaction.controller.js
import Director from '../models/director.model.js';
import Expense from '../models/expense.model.js';
import IncomeTransaction from '../models/incomeTransaction.model.js';
import Student from '../models/student.model.js';
import User from '../models/user.model.js';
import { withMoney } from '../services/directorService.js';
import { createIncome } from '../services/incomeService.js';
import { getIncomeFigures } from '../services/moneyService.js';
import { errorHandler } from '../utils/error.js';
import { handle, inTransaction } from '../utils/handle.js';
import { contains, dated, getPage } from '../utils/money.js';

const SORTS = ['incomeDate', 'amount'];
const SHARED = ['amount', 'incomeDate', 'paymentMethod', 'reference', 'description', 'notes', 'status'];
// What each source has besides
const DETAILS = {
  director_investment: ['directorId', 'investmentType', 'repaymentTerms', 'interestRate'],
  grant: ['donorName', 'donorType', 'grantReference', 'grantPeriod'],
  donation: ['donorName', 'donorType']
};

const getSources = (sourceType) => sourceType?.split(',').filter(Boolean) || [];

const withPeople = (query) => query
  .populate({ path: 'studentId', select: 'user', populate: { path: 'user', select: 'name' } })
  .populate('courseId', 'courseCode name')
  .populate('directorId', 'name email')
  .populate('recordedBy', 'name');

/** Matches the number, wording, reference, or the name of whoever paid */
const search = async (text) => {
  const has = contains(text);
  const users = await User.find({ name: has }).distinct('_id');
  const [students, directors] = await Promise.all([
    Student.find({ user: { $in: users } }).distinct('_id'),
    Director.find({ name: has }).distinct('_id')
  ]);
  return {
    $or: [
      ...['transactionNumber', 'description', 'reference', 'donorName'].map(field => ({ [field]: has })),
      { studentId: { $in: students } }, { directorId: { $in: directors } }
    ]
  };
};

// @desc    A page of income, newest first
// @route   GET /api/income?page&limit&sourceType=<one or more, with commas>&status&startDate&endDate&search&sortBy&sortOrder
//          `unused=true` gives only money not yet matched to an expense
// @access  Private (Admin only)
export const getIncomeTransactions = handle(async (req, res) => {
  const { page, limit, sourceType, status, startDate, endDate, unused, sortBy, sortOrder } = req.query;
  const sources = getSources(sourceType);
  const match = {
    ...(sources.length && { sourceType: { $in: sources } }),
    ...(status && { status }),
    ...dated('incomeDate', startDate, endDate),
    ...(unused === 'true' && { status: 'received', unallocatedAmount: { $gt: 0 } }),
    ...(req.query.search?.trim() && await search(req.query.search))
  };
  const field = SORTS.includes(sortBy) ? sortBy : 'incomeDate';
  const [{ rows, pagination }, [received]] = await Promise.all([
    // The id keeps records of the same day in one order across pages
    getPage(IncomeTransaction, match, { page, limit, sort: { [field]: sortOrder === 'asc' ? 1 : -1, _id: -1 } }, withPeople),
    IncomeTransaction.aggregate([
      { $match: { $and: [match, { status: 'received' }] } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ])
  ]);
  res.json({ success: true, data: rows, pagination, summary: { received: received?.total || 0, count: received?.count || 0 } });
});

// @desc    One income record, with the expenses it was matched to
// @route   GET /api/income/:id
// @access  Private (Admin only)
export const getIncomeTransaction = handle(async (req, res) => {
  const [income, expenses] = await Promise.all([
    withPeople(IncomeTransaction.findById(req.params.id)).lean(),
    Expense.find({ 'fundingSources.incomeTransactionId': req.params.id }).select('expenseNumber vendor paymentDate fundingSources').lean()
  ]);
  if (!income) throw errorHandler(404, 'Income record not found');

  const usedFor = expenses.map(({ _id, expenseNumber, vendor, paymentDate, fundingSources }) => ({
    _id, expenseNumber, vendor, paymentDate,
    amount: fundingSources
      .filter(source => String(source.incomeTransactionId) === String(income._id))
      .reduce((sum, source) => sum + source.amount, 0)
  }));
  res.json({ success: true, data: { ...income, usedFor } });
});

/** What was sent, without anything that does not belong to the source */
const read = (body, sourceType) => {
  const details = Object.fromEntries(
    [...SHARED, ...(DETAILS[sourceType] || [])].filter(name => body[name] !== undefined).map(name => [name, body[name]])
  );
  if (details.amount !== undefined && !(Number(details.amount) > 0)) throw errorHandler(400, 'Enter an amount above zero');
  return details;
};

const checkDirector = async (income, session) => {
  if (income.sourceType !== 'director_investment') return;
  const director = income.directorId && await Director.findById(income.directorId).session(session);
  if (!director) throw errorHandler(400, 'Choose the director');
};

/** A loan cannot become smaller than what was already paid back */
const checkLoans = async (directorId, session) => {
  const director = directorId && await Director.findById(directorId).session(session);
  if (!director) return;
  const [{ money }] = await withMoney([director], session);
  if (money.repaid > money.loans) {
    throw errorHandler(400, `${director.name} has already been paid back KSh ${money.repaid.toLocaleString()} of their loans. Remove that repayment first.`);
  }
};

// @desc    Record income, other than fees
// @route   POST /api/income
// @access  Private (Admin only)
export const createIncomeTransaction = handle(async (req, res) => {
  const { sourceType } = req.body;
  const details = read(req.body, sourceType);
  if (!details.amount) throw errorHandler(400, 'Enter an amount above zero');
  const income = await inTransaction(async (session) => {
    await checkDirector({ sourceType, ...details }, session);
    return createIncome({ sourceType, ...details }, req.user._id, session);
  });
  res.status(201).json({ success: true, data: income, message: 'Income recorded' });
});

const findOwn = async (id, session) => {
  const income = await IncomeTransaction.findById(id).session(session);
  if (!income) throw errorHandler(404, 'Income record not found');
  if (income.sourceType === 'fees') throw errorHandler(400, 'This came from a student payment. Change the payment and this follows.');
  if (income.allocatedAmount > 0) throw errorHandler(400, 'This money was matched to an expense. Undo that expense payment first.');
  return income;
};

// @desc    Correct an income record
// @route   PUT /api/income/:id
// @access  Private (Admin only)
export const updateIncomeTransaction = handle(async (req, res) => {
  const income = await inTransaction(async (session) => {
    const found = await findOwn(req.params.id, session);
    const previous = found.directorId;
    found.set(read(req.body, found.sourceType));
    await checkDirector(found, session);
    await found.save({ session });
    await checkLoans(previous, session);
    return found;
  });
  res.json({ success: true, data: income, message: 'Income updated' });
});

// @desc    Delete an income record
// @route   DELETE /api/income/:id
// @access  Private (Admin only)
export const deleteIncomeTransaction = handle(async (req, res) => {
  await inTransaction(async (session) => {
    const income = await findOwn(req.params.id, session);
    await income.deleteOne({ session });
    await checkLoans(income.directorId, session);
  });
  res.json({ success: true, message: 'Income deleted' });
});

// @desc    Money received by source and month
// @route   GET /api/income/stats?startDate&endDate&sourceType
// @access  Private (Admin only)
export const getIncomeStats = handle(async (req, res) => {
  const { startDate, endDate, sourceType } = req.query;
  const sources = getSources(sourceType);
  res.json({ success: true, data: await getIncomeFigures({ startDate, endDate, sources: sources.length ? sources : null }) });
});
