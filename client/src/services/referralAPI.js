// src/services/referralAPI.js
import api from './api';

export const referralAPI = {
  getReferrers: (params) => api.get('/referrals', { params }),
  getStats: () => api.get('/referrals/stats'),
  getOne: (id) => api.get(`/referrals/${id}`),
  create: (data) => api.post('/referrals', data),
  update: (id, data) => api.put(`/referrals/${id}`, data),
  remove: (id) => api.delete(`/referrals/${id}`),
  /** Takes { amount, paymentReference } */
  payBonus: (id, data) => api.post(`/referrals/${id}/bonus`, data),
  removeBonus: (id, paymentId) => api.delete(`/referrals/${id}/bonus/${paymentId}`)
};
