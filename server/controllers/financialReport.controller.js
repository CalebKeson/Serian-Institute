// controllers/financialReport.controller.js
import Director from '../models/director.model.js';
import { getBudgetReport } from '../services/budgetService.js';
import { withMoney } from '../services/directorService.js';
import { getBalanceSheet, getCashFlowReport, getExpenseSteps, getLatestMoney, getProfitAndLoss } from '../services/moneyService.js';
import { errorHandler } from '../utils/error.js';
import { handle } from '../utils/handle.js';
import { getMonth, isDay } from '../utils/money.js';

const getRange = ({ startDate, endDate, groupBy }) => {
  if (!isDay(startDate) || !isDay(endDate) || startDate > endDate) throw errorHandler(400, 'Choose a first and a last day');
  return { startDate, endDate, groupBy: groupBy === 'quarter' ? 'quarter' : 'month' };
};

const report = (build) => handle(async (req, res) => {
  res.json({ success: true, data: await build(getRange(req.query)) });
});

// All take ?startDate&endDate&groupBy=month|quarter. Private (Admin only).
// @route   GET /api/financial/profit-loss
export const getProfitLoss = report(getProfitAndLoss);

// @route   GET /api/financial/cash-flow
export const getCashFlow = report(getCashFlowReport);

// @desc    Profit and loss, cash flow and balance sheet together
// @route   GET /api/financial/statements
export const getStatements = report(async (range) => {
  const [profitLoss, cashFlow, balance] = await Promise.all([
    getProfitAndLoss(range), getCashFlowReport(range), getBalanceSheet(range.endDate)
  ]);
  return { profitLoss, cashFlow, balance };
});

// @desc    What the financial dashboard shows
// @route   GET /api/financial/overview
export const getOverview = report(async (range) => {
  const month = getMonth(new Date());
  const [profitLoss, cashFlow, steps, latest, budget, directors] = await Promise.all([
    getProfitAndLoss(range), getCashFlowReport(range), getExpenseSteps(), getLatestMoney(),
    getBudgetReport(`${month.slice(0, 4)}-01`, month), Director.find().then(found => withMoney(found))
  ]);
  return {
    profitLoss,
    cash: { opening: cashFlow.opening, closing: cashFlow.closing },
    steps,
    latest,
    overBudget: budget.rows.filter(row => row.standing === 'over').map(({ _id, name, budget: planned, spent }) => ({ _id, name, budget: planned, spent })),
    loansOwed: directors.reduce((sum, director) => sum + director.money.owed, 0)
  };
});

// @desc    Budget and spending for each category
// @route   GET /api/financial/budget-vs-actual?first=2026-01&last=2026-12
export const getBudgetVsActual = handle(async (req, res) => {
  const { first, last } = req.query;
  if (!isDay(`${first}-01`) || !isDay(`${last}-01`) || first > last) throw errorHandler(400, 'Choose a period');
  res.json({ success: true, data: await getBudgetReport(first, last) });
});
