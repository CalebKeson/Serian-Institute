// src/services/incomeAPI.js
import api from './api';

export const incomeAPI = {
  /** @param {object} params - page, limit, search, sourceType (one or more, with commas), status, startDate, endDate, unused, sortBy, sortOrder */
  getIncome: (params) => api.get('/income', { params }),
  getOne: (id) => api.get(`/income/${id}`),
  create: (income) => api.post('/income', income),
  update: (id, income) => api.put(`/income/${id}`, income),
  remove: (id) => api.delete(`/income/${id}`),
  /** @param {object} params - startDate, endDate, sourceType */
  getStats: (params) => api.get('/income/stats', { params })
};
