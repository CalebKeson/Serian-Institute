// controllers/director.controller.js
import Director from '../models/director.model.js';
import IncomeTransaction from '../models/incomeTransaction.model.js';
import { withMoney } from '../services/directorService.js';
import NotificationService from '../services/notificationService.js';
import { errorHandler } from '../utils/error.js';
import { handle, inTransaction } from '../utils/handle.js';
import { isDay } from '../utils/money.js';

const FIELDS = ['name', 'email', 'phone', 'address', 'role', 'shareholding', 'isActive', 'notes'];
const INVESTMENT = { sourceType: 'director_investment' };

const notify = async (title, message, id) => {
  try {
    await NotificationService.createForRole('admin', { title, message, type: 'system', actionUrl: id ? `/directors/${id}` : '/directors' });
  } catch (error) {
    console.error('Could not notify the admins:', error);
  }
};

const findOne = async (id, session = null) => {
  const director = await Director.findById(id).session(session);
  if (!director) throw errorHandler(404, 'Director not found');
  return director;
};

// What was put in and paid back, newest first
const listMoney = (investments, directors) => [
  ...investments.map(row => ({
    _id: row._id, incomeId: row._id, isIn: true, date: row.incomeDate, kind: row.investmentType || 'equity',
    amount: row.amount, status: row.status, directorId: row.directorId, method: row.paymentMethod,
    reference: row.reference, description: row.description, repaymentTerms: row.repaymentTerms, interestRate: row.interestRate
  })),
  ...directors.flatMap(director => (director.repayments || []).map(row => ({
    _id: row._id, isIn: false, date: row.paymentDate, kind: row.type, amount: row.amount, status: 'paid',
    directorId: director._id, method: row.paymentMethod, reference: row.reference, description: row.description
  })))
].sort((a, b) => b.date - a.date);

// @desc    Every director with what they put in, and every investment and repayment
// @route   GET /api/directors
// @access  Private (Admin only)
export const getDirectors = handle(async (req, res) => {
  const [found, investments] = await Promise.all([
    Director.find().sort({ name: 1 }),
    IncomeTransaction.find({ ...INVESTMENT, directorId: { $ne: null } }).lean()
  ]);
  const directors = await withMoney(found);
  const names = new Map(directors.map(director => [String(director._id), director.name]));
  res.json({
    success: true,
    data: directors.map(({ repayments: _, ...director }) => director),
    money: listMoney(investments, directors).map(row => ({ ...row, directorName: names.get(String(row.directorId)) || 'Unknown director' }))
  });
});

// @desc    One director, with their investments and repayments
// @route   GET /api/directors/:id
// @access  Private (Admin only)
export const getDirector = handle(async (req, res) => {
  const found = await findOne(req.params.id);
  const investments = await IncomeTransaction.find({ ...INVESTMENT, directorId: found._id }).lean();
  const [{ repayments, ...director }] = await withMoney([found]);
  res.json({ success: true, data: { ...director, history: listMoney(investments, [{ _id: director._id, repayments }]) } });
});

const read = async (body, director) => {
  const details = Object.fromEntries(FIELDS.filter(field => body[field] !== undefined).map(field => [field, body[field]]));
  const email = details.email?.trim().toLowerCase();
  if (email && await Director.exists({ email, _id: { $ne: director?._id } })) throw errorHandler(400, 'There is already a director with this email');
  return details;
};

// @route   POST /api/directors
// @access  Private (Admin only)
export const createDirector = handle(async (req, res) => {
  const director = await Director.create({ ...await read(req.body), createdBy: req.user._id });
  await notify('New director added', `${director.name} was added as a director (${director.role}).`, director._id);
  res.status(201).json({ success: true, data: director, message: 'Director added' });
});

// @route   PUT /api/directors/:id
// @access  Private (Admin only)
export const updateDirector = handle(async (req, res) => {
  const director = await findOne(req.params.id);
  director.set(await read(req.body, director));
  const hasChanged = director.isModified();
  await director.save();
  if (hasChanged) await notify('Director updated', `${director.name}'s details were changed.`, director._id);
  res.json({ success: true, data: director, message: 'Director updated' });
});

// @desc    Record part of a loan paid back, or a dividend
// @route   POST /api/directors/:id/repayment  { amount, type, paymentDate, paymentMethod, reference, description }
// @access  Private (Admin only)
export const recordDirectorRepayment = handle(async (req, res) => {
  const { type = 'repayment', paymentDate, paymentMethod, reference, description } = req.body;
  const amount = Number(req.body.amount);
  if (!(amount > 0)) throw errorHandler(400, 'Enter an amount above zero');
  if (!isDay(paymentDate)) throw errorHandler(400, 'Enter the date it was paid');

  const director = await inTransaction(async (session) => {
    const found = await findOne(req.params.id, session);
    const [{ money }] = await withMoney([found], session);
    if (type === 'repayment' && amount > money.owed) {
      throw errorHandler(400, `The college owes ${found.name} KSh ${money.owed.toLocaleString()} in loans, so more cannot be paid back`);
    }
    found.repayments.push({ amount, type, paymentDate, paymentMethod, reference, description, recordedBy: req.user._id });
    return found.save({ session });
  });
  await notify(
    type === 'dividend' ? 'Dividend paid' : 'Director loan repayment',
    `KSh ${amount.toLocaleString()} was paid to ${director.name}.`, director._id
  );
  res.status(201).json({ success: true, message: type === 'dividend' ? 'Dividend recorded' : 'Repayment recorded' });
});

// @desc    Remove a repayment recorded by mistake
// @route   DELETE /api/directors/:id/repayment/:repaymentId
// @access  Private (Admin only)
export const deleteDirectorRepayment = handle(async (req, res) => {
  const director = await findOne(req.params.id);
  if (!director.repayments.id(req.params.repaymentId)) throw errorHandler(404, 'Repayment not found');
  director.repayments.pull(req.params.repaymentId);
  await director.save();
  res.json({ success: true, message: 'Repayment removed' });
});

// @route   DELETE /api/directors/:id
// @access  Private (Admin only)
export const deleteDirector = handle(async (req, res) => {
  const director = await findOne(req.params.id);
  const hasMoney = director.repayments.length || director.totalRepaid || await IncomeTransaction.exists({ directorId: director._id });
  if (hasMoney) throw errorHandler(400, 'Money is recorded for this director, so they cannot be deleted. Mark them inactive instead.');
  await director.deleteOne();
  await notify('Director removed', `${director.name} was removed from the directors.`);
  res.json({ success: true, message: 'Director deleted' });
});
