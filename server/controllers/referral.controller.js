// controllers/referral.controller.js
// The people who send students to the college, and the bonus each has earned.

import Referral from '../models/referral.model.js';
import NotificationService from '../services/notificationService.js';
import { errorHandler } from '../utils/error.js';
import { handle } from '../utils/handle.js';
import { getAdmissionNumber } from '../utils/admissionNumbers.js';
import { contains, getPage } from '../utils/money.js';

const FIELDS = ['referrerName', 'referrerType', 'referrerContact', 'referrerEmail', 'referrerDepartment', 'bonusPerStudent', 'notes', 'isActive'];
const SORTS = ['referrerName', 'totalReferrals', 'bonusEarned', 'createdAt'];

const pick = (body) => Object.fromEntries(FIELDS.filter(field => body[field] !== undefined).map(field => [field, body[field]]));

const money = (amount) => `KSh ${amount.toLocaleString('en-US')}`;

const withPeople = (query) => query
  .populate({ path: 'studentsReferred', select: 'admissionNumbers status user', populate: { path: 'user', select: 'name' } })
  .populate('createdBy', 'name')
  .populate('bonusPayments.paidBy', 'name');

/** What the pages show, with each student as a name and a number */
const present = (referrer) => ({
  ...referrer.toObject(),
  studentsReferred: referrer.studentsReferred.map(student => ({
    _id: student._id,
    name: student.user?.name || 'No name',
    admissionNumber: getAdmissionNumber(student),
    status: student.status
  }))
});

const find = async (id) => {
  const referrer = await Referral.findById(id);
  if (!referrer) throw errorHandler(404, 'Referrer not found');
  return referrer;
};

const refuseDouble = async ({ _id, referrerName, referrerType }) => {
  const { $regex } = contains(referrerName);
  const double = await Referral.exists({
    _id: { $ne: _id }, referrerType, referrerName: { $regex: `^${$regex}$`, $options: 'i' }
  });
  if (double) throw errorHandler(400, 'There is already a referrer with this name and type');
};

/** Such as EMP0007: one more than the highest so far, so a deleted one is not used again */
const nextCode = async (referrerType) => {
  const codes = await Referral.distinct('referrerCode');
  const highest = Math.max(0, ...codes.map(code => Number(/\d+$/.exec(code || '')?.[0]) || 0));
  return `${referrerType.slice(0, 3).toUpperCase()}${String(highest + 1).padStart(4, '0')}`;
};

const tellAdmins = (title, message, actionUrl = '/referrers') =>
  NotificationService.createForRole('admin', { title, message, type: 'system', actionUrl });

// @route   GET /api/referrals
export const getReferrers = handle(async (req, res) => {
  const { page, limit, search, type, isActive, sortBy, sortOrder } = req.query;
  const match = {
    ...(search && { $or: ['referrerName', 'referrerCode', 'referrerContact', 'referrerEmail'].map(field => ({ [field]: contains(search) })) }),
    ...(type && { referrerType: String(type) }),
    ...(isActive && { isActive: isActive === 'true' })
  };
  const down = sortOrder === 'asc' ? 1 : -1;
  const sort = { [SORTS.includes(sortBy) ? sortBy : 'totalReferrals']: down, referrerName: 1 };
  if (sortBy === 'referrerName') sort.referrerName = down;

  const [{ rows, pagination }, summary] = await Promise.all([
    getPage(Referral, match, { page, limit, sort }, withPeople),
    Referral.getSummary()
  ]);
  res.json({ success: true, data: rows.map(present), pagination, summary });
});

// @desc    Everyone in order of the students they sent, and the totals of each type
// @route   GET /api/referrals/stats
export const getReferralStats = handle(async (req, res) => {
  const [summary, rows] = await Promise.all([
    Referral.getSummary(),
    Referral.find().sort({ totalReferrals: -1, bonusEarned: -1, referrerName: 1 })
      .select('referrerName referrerType referrerCode isActive totalReferrals bonusPerStudent bonusEarned bonusPaid bonusPayments')
  ]);
  const ranking = rows.map(row => row.toObject());
  const types = {};
  ranking.forEach(({ referrerType, totalReferrals }) => {
    types[referrerType] = (types[referrerType] || 0) + totalReferrals;
  });
  const byType = Object.entries(types)
    .map(([type, students]) => ({ type, students }))
    .filter(({ students }) => students)
    .sort((a, b) => b.students - a.students);
  res.json({ success: true, data: { summary, ranking, byType } });
});

// @route   GET /api/referrals/:id
export const getReferrer = handle(async (req, res) => {
  const referrer = await withPeople(Referral.findById(req.params.id));
  if (!referrer) throw errorHandler(404, 'Referrer not found');
  res.json({ success: true, data: present(referrer) });
});

// @route   POST /api/referrals
export const createReferrer = handle(async (req, res) => {
  const referrer = new Referral({ ...pick(req.body), createdBy: req.user._id });
  await referrer.validate();
  await refuseDouble(referrer);
  referrer.referrerCode = await nextCode(referrer.referrerType);
  await referrer.save();

  await tellAdmins('New Referrer Added', `${referrer.referrerName} was added as a referrer, with the code ${referrer.referrerCode}`);
  res.status(201).json({ success: true, message: 'Referrer added', data: referrer });
});

// @route   PUT /api/referrals/:id
export const updateReferrer = handle(async (req, res) => {
  const referrer = await find(req.params.id);
  referrer.set(pick(req.body));
  await referrer.validate();
  if (referrer.isModified('referrerName') || referrer.isModified('referrerType')) await refuseDouble(referrer);
  if (!referrer.referrerCode) referrer.referrerCode = await nextCode(referrer.referrerType);

  const hasNewBonus = referrer.isModified('bonusPerStudent');
  await referrer.save();
  if (hasNewBonus) {
    await tellAdmins('Referral Bonus Changed', `${referrer.referrerName} now gets ${money(referrer.bonusPerStudent)} for each student`);
  }
  res.json({ success: true, message: 'Referrer updated', data: referrer });
});

// @route   DELETE /api/referrals/:id
export const deleteReferrer = handle(async (req, res) => {
  const referrer = await find(req.params.id);
  if (referrer.studentsReferred.length || referrer.bonusPayments.length) {
    throw errorHandler(400, `${referrer.referrerName} has students or payments recorded, so cannot be deleted. Make them inactive instead.`);
  }
  await referrer.deleteOne();
  await tellAdmins('Referrer Deleted', `${referrer.referrerName} was deleted by ${req.user.name}`);
  res.json({ success: true, message: 'Referrer deleted' });
});

// @route   POST /api/referrals/:id/bonus
export const recordBonusPayment = handle(async (req, res) => {
  const referrer = await find(req.params.id);
  const amount = Number(req.body.amount);
  if (!(amount > 0)) throw errorHandler(400, 'Enter how much was paid');
  if (!referrer.bonusOwed) throw errorHandler(400, `${referrer.referrerName} is not owed a bonus`);
  if (amount > referrer.bonusOwed) throw errorHandler(400, `Only ${money(referrer.bonusOwed)} is owed`);

  referrer.bonusPayments.push({ amount, reference: req.body.paymentReference, paidBy: req.user._id });
  await referrer.save();

  await tellAdmins('Referral Bonus Paid', `${money(amount)} was paid to ${referrer.referrerName}. ${referrer.bonusOwed ? `${money(referrer.bonusOwed)} is still owed.` : 'Nothing more is owed.'}`);
  res.json({ success: true, message: 'Bonus payment recorded', data: referrer });
});

// @desc    Take back a bonus payment recorded by mistake
// @route   DELETE /api/referrals/:id/bonus/:paymentId
export const removeBonusPayment = handle(async (req, res) => {
  const referrer = await find(req.params.id);
  const payment = referrer.bonusPayments.id(req.params.paymentId);
  if (!payment) throw errorHandler(404, 'Payment not found');

  payment.deleteOne();
  // Otherwise the old "paid" mark would count again once the last payment is gone
  if (!referrer.bonusPayments.length) referrer.bonusPaid = false;
  await referrer.save();
  await tellAdmins('Referral Bonus Payment Removed', `${money(payment.amount)} recorded for ${referrer.referrerName} was removed by ${req.user.name}`);
  res.json({ success: true, message: 'Payment removed', data: referrer });
});
