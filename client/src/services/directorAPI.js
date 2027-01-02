// src/services/directorAPI.js
import api from './api';

export const directorAPI = {
  /** Every director, and in `money` every investment and repayment */
  getDirectors: () => api.get('/directors'),
  getOne: (id) => api.get(`/directors/${id}`),
  create: (director) => api.post('/directors', director),
  update: (id, director) => api.put(`/directors/${id}`, director),
  remove: (id) => api.delete(`/directors/${id}`),
  /** @param {object} payment - amount, type (repayment or dividend), paymentDate, paymentMethod, reference, description */
  addRepayment: (id, payment) => api.post(`/directors/${id}/repayment`, payment),
  removeRepayment: (id, repaymentId) => api.delete(`/directors/${id}/repayment/${repaymentId}`)
};
