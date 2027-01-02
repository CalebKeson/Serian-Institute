// services/moneyService.js
// The figures behind the financial reports.

import Director from '../models/director.model.js';
import Expense from '../models/expense.model.js';
import IncomeTransaction from '../models/incomeTransaction.model.js';
import StudentFee from '../models/studentFee.model.js';
import { addUp, between, CAPITAL, dated, EARNED, getMonth, listMonths, monthOf, SPENT, sumBy, toPeriod } from '../utils/money.js';

// Totals for each month and source
const getIncome = (match, startDate, endDate) => IncomeTransaction.aggregate([
  { $match: { ...match, ...dated('incomeDate', startDate, endDate) } },
  { $group: { _id: { month: monthOf('$incomeDate'), source: '$sourceType' }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
  { $project: { _id: 0, month: '$_id.month', source: '$_id.source', total: 1, count: 1 } }
]);

// Totals for each month and category. `field` is the date that places an expense in time.
const getExpenses = (match, field, startDate, endDate) => Expense.aggregate([
  { $match: { ...match, ...dated(field, startDate, endDate) } },
  { $unwind: '$items' },
  { $group: { _id: { month: monthOf(`$${field}`), category: '$items.category' }, total: { $sum: '$items.amount' }, count: { $sum: 1 } } },
  { $lookup: { from: 'expensecategories', localField: '_id.category', foreignField: '_id', as: 'category' } },
  {
    $project: {
      _id: 0, month: '$_id.month', category: '$_id.category', total: 1, count: 1,
      name: { $ifNull: [{ $first: '$category.name' }, 'Unknown category'] }
    }
  }
]);

// What was paid back to directors, and the dividends they were given
const getRepayments = (startDate, endDate) => Director.aggregate([
  { $unwind: '$repayments' },
  { $match: { 'repayments.paymentDate': between(startDate, endDate) } },
  {
    $group: {
      _id: { month: monthOf('$repayments.paymentDate'), type: '$repayments.type' },
      total: { $sum: '$repayments.amount' }, count: { $sum: 1 }
    }
  },
  {
    $project: {
      _id: 0, month: '$_id.month', type: '$_id.type', category: '$_id.type', total: 1, count: 1,
      name: { $cond: [{ $eq: ['$_id.type', 'dividend'] }, 'Dividends to directors', 'Director loans paid back'] }
    }
  }
]);

const byCategory = (rows) => sumBy(rows, row => row.category, ({ name }) => ({ name }));

/** Splits rows over every period of the range, so that quiet months show too */
const overPeriods = (startDate, endDate, groupBy, lists) => {
  const periods = new Map();
  listMonths(startDate.slice(0, 7), endDate.slice(0, 7)).forEach(month => {
    periods.set(toPeriod(month, groupBy), Object.fromEntries(Object.keys(lists).map(name => [name, 0])));
  });
  Object.entries(lists).forEach(([name, rows]) => rows.forEach(row => {
    const sums = periods.get(toPeriod(row.month, groupBy));
    if (sums) sums[name] += row.total;
  }));
  return [...periods].map(([period, sums]) => ({ period, ...sums }));
};

/** Income earned less expenses, by the day each belongs to */
export const getProfitAndLoss = async ({ startDate, endDate, groupBy }) => {
  const [income, expenses] = await Promise.all([
    getIncome(EARNED, startDate, endDate),
    getExpenses(SPENT, 'expenseDate', startDate, endDate)
  ]);
  const totals = { income: addUp(income), expenses: addUp(expenses) };
  totals.profit = totals.income - totals.expenses;
  totals.margin = totals.income ? Math.round((totals.profit / totals.income) * 1000) / 10 : 0;
  return {
    totals,
    periods: overPeriods(startDate, endDate, groupBy, { income, expenses })
      .map(period => ({ ...period, profit: period.income - period.expenses })),
    income: sumBy(income, row => row.source),
    expenses: byCategory(expenses)
  };
};

/** Money that came in and went out, by the day it moved. It opens with everything before the first day. */
export const getCashFlowReport = async ({ startDate, endDate, groupBy }) => {
  const received = { status: 'received' };
  const paid = { status: 'paid' };
  const [allIn, allPaid, allRepaid] = await Promise.all([
    getIncome(received, undefined, endDate), getExpenses(paid, 'paymentDate', undefined, endDate), getRepayments(undefined, endDate)
  ]);
  const [incoming, expenses, repaid] = await Promise.all([
    getIncome(received, startDate, endDate), getExpenses(paid, 'paymentDate', startDate, endDate), getRepayments(startDate, endDate)
  ]);
  const outgoing = [...expenses, ...repaid];
  const totals = { in: addUp(incoming), out: addUp(outgoing) };
  const closing = addUp(allIn) - addUp(allPaid) - addUp(allRepaid);
  let balance = closing - totals.in + totals.out;
  return {
    opening: balance,
    closing,
    totals: { ...totals, net: totals.in - totals.out },
    periods: overPeriods(startDate, endDate, groupBy, { in: incoming, out: outgoing }).map(period => {
      balance += period.in - period.out;
      return { ...period, net: period.in - period.out, closing: balance };
    }),
    in: sumBy(incoming, row => row.source),
    out: byCategory(outgoing)
  };
};

const sumIncome = async (match, endDate) => {
  const [row] = await IncomeTransaction.aggregate([
    { $match: { ...match, incomeDate: between(undefined, endDate) } },
    { $group: { _id: null, total: { $sum: '$amount' } } }
  ]);
  return row?.total || 0;
};

const sumExpenses = async (match) => {
  const [row] = await Expense.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]);
  return row?.total || 0;
};

/** What the college has and owes at the end of a day */
export const getBalanceSheet = async (endDate) => {
  const until = between(undefined, endDate);
  const received = { status: 'received', sourceType: 'director_investment' };
  const [earned, loans, shares, spent, paid, repayments, [owed]] = await Promise.all([
    sumIncome(EARNED, endDate),
    sumIncome({ ...received, investmentType: 'loan' }, endDate),
    sumIncome({ ...received, investmentType: { $nin: ['loan', 'donation'] } }, endDate),
    sumExpenses({ ...SPENT, expenseDate: until }),
    sumExpenses({ status: 'paid', paymentDate: until }),
    getRepayments(undefined, endDate),
    StudentFee.aggregate([{ $match: { totalBalance: { $gt: 0 } } }, { $group: { _id: null, total: { $sum: '$totalBalance' } } }])
  ]);
  const repaid = addUp(repayments.filter(row => row.type === 'repayment'));
  const dividends = addUp(repayments.filter(row => row.type === 'dividend'));
  const liabilities = { bills: spent - paid, loans: loans - repaid };
  const equity = { shares, profit: earned - spent - dividends };
  return {
    cash: earned + loans + shares - paid - repaid - dividends,
    liabilities: { ...liabilities, total: liabilities.bills + liabilities.loans },
    equity: { ...equity, total: equity.shares + equity.profit },
    feesOwed: owed?.total || 0
  };
};

const COUNT = { total: { $sum: '$totalAmount' }, count: { $sum: 1 } };
const NOTHING = { total: 0, count: 0 };

/** Expenses at each step: draft, pending, approved, paid */
export const getExpenseSteps = async (match = {}) => {
  const rows = await Expense.aggregate([{ $match: match }, { $group: { _id: '$status', ...COUNT } }]);
  return Object.fromEntries(['draft', 'pending', 'approved', 'paid'].map(step => {
    const { total, count } = rows.find(row => row._id === step) || NOTHING;
    return [step, { total, count }];
  }));
};

const RECENT = 6;

/** The latest money in and out together */
export const getLatestMoney = async () => {
  const [income, expenses] = await Promise.all([
    IncomeTransaction.find({ status: 'received' }).sort({ incomeDate: -1, _id: -1 }).limit(RECENT)
      .select('sourceType amount incomeDate donorName description studentId directorId')
      .populate({ path: 'studentId', select: 'user', populate: { path: 'user', select: 'name' } })
      .populate('directorId', 'name').lean(),
    Expense.find({ status: 'paid' }).sort({ paymentDate: -1, _id: -1 }).limit(RECENT).select('vendor description totalAmount paymentDate').lean()
  ]);
  return [
    ...income.map(row => ({
      id: row._id, isIncome: true, date: row.incomeDate, amount: row.amount, source: row.sourceType,
      name: row.studentId?.user?.name || row.directorId?.name || row.donorName || row.description
    })),
    ...expenses.map(row => ({ id: row._id, isIncome: false, date: row.paymentDate, amount: row.totalAmount, name: row.vendor, note: row.description }))
  ].sort((a, b) => b.date - a.date).slice(0, RECENT);
};

const getSpan = async (Model, match, field, startDate, endDate) => {
  if (startDate && endDate) return [startDate, endDate];
  const [first, last] = await Promise.all([1, -1].map(order => Model.findOne(match).sort({ [field]: order }).select(field).lean()));
  if (!first) return null;
  return [startDate || `${getMonth(first[field])}-01`, endDate || `${getMonth(last[field])}-28`];
};

const describe = (rows) => {
  const total = addUp(rows);
  const count = addUp(rows, 'count');
  return { total, count, average: count ? Math.round(total / count) : 0 };
};

/** Money received, by source and month. Shares and loans from directors are included. */
export const getIncomeFigures = async ({ startDate, endDate, sources }) => {
  const match = { status: 'received', ...(sources && { sourceType: { $in: sources } }) };
  const [rows, capital, span] = await Promise.all([
    getIncome(match, startDate, endDate),
    getIncome({ ...match, $and: [CAPITAL] }, startDate, endDate),
    getSpan(IncomeTransaction, match, 'incomeDate', startDate, endDate)
  ]);
  return {
    ...describe(rows),
    capital: addUp(capital),
    bySource: sumBy(rows, row => row.source),
    byMonth: span ? overPeriods(...span, 'month', { total: rows }) : []
  };
};

/** Expenses approved or paid, by category and month, and how many wait at each step */
export const getExpenseFigures = async ({ startDate, endDate }) => {
  const [rows, steps, span] = await Promise.all([
    getExpenses(SPENT, 'expenseDate', startDate, endDate),
    getExpenseSteps(dated('expenseDate', startDate, endDate)),
    getSpan(Expense, SPENT, 'expenseDate', startDate, endDate)
  ]);
  const count = steps.approved.count + steps.paid.count;
  const total = addUp(rows);
  return {
    total, count, average: count ? Math.round(total / count) : 0, steps,
    byCategory: byCategory(rows),
    byMonth: span ? overPeriods(...span, 'month', { total: rows }) : []
  };
};
