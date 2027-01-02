// services/budgetService.js
// What was planned for each expense category, and what was spent.

import Expense from '../models/expense.model.js';
import ExpenseCategory from '../models/expenseCategory.model.js';
import { addUp, between, getMonth, listMonths, SPENT } from '../utils/money.js';

/** What a category may spend in one month. A quarterly or yearly budget is shared equally over its months. */
const getMonthBudget = (category, month) => {
  if (category.budgetType === 'one-time') {
    return addUp(category.oneTimeBudgets.filter(item => item.status !== 'cancelled' && getMonth(item.date) === month), 'amount');
  }
  const { budgetType, budgetPeriod, budgetAmount, budgetStartMonth: first, budgetEndMonth: last } = category;
  const number = Number(month.slice(5));
  if (budgetType !== 'recurring' || number < first || number > last) return 0;
  return budgetAmount / { monthly: 1, quarterly: 3, yearly: last - first + 1 }[budgetPeriod];
};

const getStanding = (budget, spent) => {
  if (!budget) return 'none';
  if (spent > budget) return 'over';
  return spent >= budget * 0.9 ? 'near' : 'within';
};

/**
 * Every category in order, each followed by those under it. `budget` and `spent`
 * include the categories under it; `ownBudget` and `ownSpent` do not.
 * @param {string} first - The first month, such as "2026-01"
 * @param {string} last - The last month
 */
export const getBudgetReport = async (first, last) => {
  const [year, month] = last.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const [categories, spending, used] = await Promise.all([
    ExpenseCategory.find().sort({ name: 1 }).lean(),
    Expense.aggregate([
      { $match: { ...SPENT, expenseDate: between(`${first}-01`, `${last}-${lastDay}`) } },
      { $unwind: '$items' },
      { $group: { _id: '$items.category', total: { $sum: '$items.amount' } } }
    ]),
    Expense.distinct('items.category')
  ]);
  const months = listMonths(first, last);
  const spentOn = new Map(spending.map(row => [String(row._id), row.total]));
  const inUse = new Set(used.map(String));
  const ids = new Set(categories.map(category => String(category._id)));
  const under = new Map();
  categories.forEach(category => {
    const parent = category.parentCategory && ids.has(String(category.parentCategory)) ? String(category.parentCategory) : 'top';
    under.set(parent, [...(under.get(parent) || []), category]);
  });

  const list = (parent, depth) => (under.get(parent) || []).flatMap(category => {
    const id = String(category._id);
    const children = list(id, depth + 1);
    const direct = children.filter(child => child.depth === depth + 1);
    const ownBudget = Math.round(months.reduce((sum, key) => sum + getMonthBudget(category, key), 0));
    const ownSpent = spentOn.get(id) || 0;
    const budget = ownBudget + addUp(direct, 'budget');
    const spent = ownSpent + addUp(direct, 'spent');
    return [{
      ...category, depth, ownBudget, ownSpent, budget, spent, left: budget - spent, standing: getStanding(budget, spent),
      canDelete: !inUse.has(id) && !direct.length
    }, ...children];
  });

  const rows = list('top', 0);
  const top = rows.filter(row => !row.depth);
  const totals = { budget: addUp(top, 'budget'), spent: addUp(top, 'spent') };
  return { rows, totals: { ...totals, left: totals.budget - totals.spent, unplanned: addUp(rows.filter(row => !row.ownBudget), 'ownSpent') } };
};
