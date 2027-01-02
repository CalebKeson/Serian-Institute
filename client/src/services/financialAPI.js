// src/services/financialAPI.js
import api from './api';

// `range` is startDate, endDate and groupBy (month or quarter)
export const financialAPI = {
  getOverview: (range) => api.get('/financial/overview', { params: range }),
  getProfitLoss: (range) => api.get('/financial/profit-loss', { params: range }),
  getCashFlow: (range) => api.get('/financial/cash-flow', { params: range }),
  getStatements: (range) => api.get('/financial/statements', { params: range }),
  /** @param {object} period - first and last month, such as 2026-01 */
  getBudget: (period) => api.get('/financial/budget-vs-actual', { params: period })
};
