// src/utils/money.js
// The wording of the income, expenses, directors and reports pages.

import { Coffee, FileText, Gift, HandCoins, Landmark, Wallet } from 'lucide-react';
import { getMonthLabel } from './dashboardUtils';
import { formatCurrency } from './feeFormatter';

const GREEN = 'bg-green-100 text-green-800';
const BLUE = 'bg-blue-100 text-blue-800';
const ORANGE = 'bg-orange-100 text-orange-800';
const RED = 'bg-red-100 text-red-800';
const GREY = 'bg-gray-100 text-gray-700';
const PURPLE = 'bg-purple-100 text-purple-800';

/** With the minus sign in front of the currency */
export const formatMoney = (amount) => (amount < 0 ? `-${formatCurrency(-amount)}` : formatCurrency(amount));

export const SOURCES = [
  { key: 'fees', label: 'Student fees', icon: Wallet },
  { key: 'director_investment', label: 'Director', note: 'Shares, a loan or a gift', icon: Landmark },
  { key: 'grant', label: 'Grant', note: 'From government or an organization', icon: HandCoins },
  { key: 'donation', label: 'Donation', note: 'A gift from a person or group', icon: Gift },
  { key: 'auxiliary', label: 'Side income', note: 'Such as printing or renting a room', icon: Coffee },
  { key: 'other', label: 'Other', note: 'Anything else', icon: FileText }
];
export const getSource = (key) => SOURCES.find(source => source.key === key)?.label || 'Other';

export const METHODS = [
  ['mpesa', 'M-Pesa'], ['bank_transfer', 'Bank transfer'], ['cash', 'Cash'], ['cheque', 'Cheque'], ['other', 'Other']
];
export const getMethod = (key) => METHODS.find(([method]) => method === key)?.[1] || 'Not given';

const INCOME = {
  received: { label: 'Received', color: GREEN },
  pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-800' },
  committed: { label: 'Promised', color: BLUE },
  cancelled: { label: 'Cancelled', color: RED }
};
export const INCOME_STATUSES = Object.entries(INCOME).map(([key, { label }]) => [key, label]);
export const getIncomeStatus = (status) => INCOME[status] || INCOME.pending;

const EXPENSE = {
  draft: { label: 'Draft', color: GREY },
  pending: { label: 'Waiting for approval', color: ORANGE },
  approved: { label: 'Approved, not paid', color: BLUE },
  paid: { label: 'Paid', color: GREEN },
  cancelled: { label: 'Cancelled', color: RED }
};
export const EXPENSE_STATUSES = ['draft', 'pending', 'approved', 'paid'].map(key => [key, EXPENSE[key].label]);
export const getExpenseStatus = (status) => EXPENSE[status] || EXPENSE.draft;

/** How a budget is doing */
const STANDING = {
  over: { label: 'Over budget', color: RED },
  near: { label: 'Nearly used', color: ORANGE },
  within: { label: 'Within budget', color: GREEN },
  none: { label: 'No budget', color: GREY }
};
export const getStanding = (standing) => STANDING[standing] || STANDING.none;

/** What passes between the college and a director */
const KINDS = {
  equity: { label: 'Shares', color: BLUE },
  loan: { label: 'Loan', color: ORANGE },
  donation: { label: 'Gift', color: PURPLE },
  repayment: { label: 'Loan paid back', color: GREEN },
  dividend: { label: 'Dividend', color: GREY }
};
export const getKind = (kind) => KINDS[kind] || KINDS.equity;

export const TERMS = [
  ['shares', 'Shares in the college'], ['dividends', 'Dividends'], ['interest', 'Interest'], ['lump_sum', 'All at once']
];
export const DONORS = [
  ['individual', 'A person'], ['organization', 'An organization'], ['government', 'Government'], ['ngo', 'An NGO'], ['other', 'Other']
];
export const ROLES = [['chairman', 'Chairperson'], ['secretary', 'Secretary'], ['treasurer', 'Treasurer'], ['member', 'Member']];

export const getLabel = (options, key) => options.find(([option]) => option === key)?.[1];

/** Who the money came from */
export const getPayer = (income) =>
  income.studentId?.user?.name || income.directorId?.name || income.donorName || income.description || getSource(income.sourceType);

/** The periods offered on the money pages */
export const RANGES = [
  ['month', 'This month'], ['lastMonth', 'Last month'], ['90', 'Last 90 days'], ['12months', 'Last 12 months'],
  ['year', 'This year'], ['lastYear', 'Last year'], ['custom', 'Choose dates']
];

/** "Apr 26" for 2026-04, "Q2 2026" for 2026-Q2 */
export const getPeriodLabel = (period) => {
  const [year, part] = period.split('-');
  return part.startsWith('Q') ? `${part} ${year}` : getMonthLabel(period, true);
};

export const getActive = (isActive) => (isActive ? { label: 'Active', color: GREEN } : { label: 'Inactive', color: GREY });
