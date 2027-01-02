// src/utils/statements.js
// The lines of each financial statement, from the figures of the server.

import { getSource } from './money';

const list = (rows, name, empty) => (rows.length ? rows.map(row => [name(row), row.total]) : [[empty, 0]]);
// The only director money that counts as income is a gift
export const nameEarned = ({ key }) => (key === 'director_investment' ? 'Gifts from directors' : getSource(key));
const nameSource = ({ key }) => (key === 'director_investment' ? 'Directors: shares, loans and gifts' : getSource(key));

export const getProfitLines = ({ income, expenses, totals }) => [
  ['Income', null, 'heading'],
  ...list(income, nameEarned, 'Nothing received'),
  ['Total income', totals.income, 'total'],
  ['Expenses', null, 'heading'],
  ...list(expenses, row => row.name, 'Nothing spent'),
  ['Total expenses', totals.expenses, 'total'],
  [totals.profit < 0 ? 'Loss' : 'Profit', Math.abs(totals.profit), 'result']
];

export const getCashLines = (cash) => [
  ['Money at the start', cash.opening, 'heading'],
  ['Money in', null, 'heading'],
  ...list(cash.in, nameSource, 'Nothing came in'),
  ['Total in', cash.totals.in, 'total'],
  ['Money out', null, 'heading'],
  ...list(cash.out, row => row.name, 'Nothing went out'),
  ['Total out', cash.totals.out, 'total'],
  ['Money at the end', cash.closing, 'result']
];

export const getBalanceLines = ({ cash, liabilities, equity }) => [
  ['What the college has', null, 'heading'],
  ['Money', cash],
  ['What it owes', null, 'heading'],
  ['Expenses approved, not paid', liabilities.bills],
  ['Loans from directors', liabilities.loans],
  ['Total owed', liabilities.total, 'total'],
  ['What belongs to the owners', null, 'heading'],
  ['Shares put in', equity.shares],
  [equity.profit < 0 ? 'Losses so far' : 'Profit kept so far', equity.profit],
  ['Total of the owners', equity.total, 'total'],
  ['Owed and owned together', liabilities.total + equity.total, 'result']
];
