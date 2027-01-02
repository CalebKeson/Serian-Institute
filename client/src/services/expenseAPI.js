// src/services/expenseAPI.js
import api from './api';

export const expenseAPI = {
  /** @param {object} params - page, limit, search, status, category, startDate, endDate, sortBy, sortOrder */
  getExpenses: (params) => api.get('/expenses', { params }),
  getOne: (id) => api.get(`/expenses/${id}`),
  create: (expense) => api.post('/expenses', expense),
  update: (id, expense) => api.put(`/expenses/${id}`, expense),
  remove: (id) => api.delete(`/expenses/${id}`),
  /** @param {object} params - startDate, endDate */
  getStats: (params) => api.get('/expenses/stats', { params }),

  submit: (id) => api.post(`/expenses/${id}/submit`),
  approve: (id) => api.post(`/expenses/${id}/approve`),
  sendBack: (id) => api.post(`/expenses/${id}/return`),
  /** @param {object} payment - paymentDate, paymentMethod, fundingSources */
  pay: (id, payment) => api.post(`/expenses/${id}/pay`, payment),
  undoPayment: (id) => api.post(`/expenses/${id}/undo-payment`),

  /** Every category in order, with its budget and spending for the year */
  getCategories: (year) => api.get('/expense-categories', { params: { year } }),
  createCategory: (category) => api.post('/expense-categories', category),
  updateCategory: (id, category) => api.put(`/expense-categories/${id}`, category),
  removeCategory: (id) => api.delete(`/expense-categories/${id}`)
};
