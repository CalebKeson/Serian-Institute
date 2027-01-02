// src/services/userAPI.js
import api from './api';

export const userAPI = {
  getUsers: (params) => api.get('/users', { params }),
  getStats: () => api.get('/users/stats'),
  getUser: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  remove: (id) => api.delete(`/users/${id}`),

  /** The account of the person signed in */
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data)
};
