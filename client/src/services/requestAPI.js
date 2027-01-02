// src/services/requestAPI.js
// Visitor requests, and the enquiries sent from the website.
import api from './api';

export const requestAPI = {
  getAll: (params) => api.get('/requests', { params }),
  getEnquiries: (params) => api.get('/requests', { params: { ...params, type: 'online' } }),
  getOne: (id) => api.get(`/requests/${id}`),
  getStats: (type) => api.get('/requests/stats', { params: { type } }),
  getTodayCount: () => api.get('/requests/today-count'),
  getStaff: () => api.get('/requests/staff'),
  create: (data) => api.post('/requests', data),
  update: (id, data) => api.put(`/requests/${id}`, data),
  remove: (id) => api.delete(`/requests/${id}`),
  addNote: (id, content) => api.post(`/requests/${id}/notes`, { content }),
  assign: (id, assignedTo) => api.post(`/requests/${id}/assign`, { assignedTo }),
  markVisited: (id) => api.post(`/requests/${id}/convert-to-visit`)
};
