// src/services/courseListAPI.js
import api from './api';

export const courseListAPI = {
  // Courses
  getAll: (includeHidden = false) =>
    api.get('/course-list', { params: { includeHidden } }),
  getOne: (id) => api.get(`/course-list/${id}`),
  create: (data) => api.post('/course-list', data),
  update: (id, data) => api.put(`/course-list/${id}`, data),
  setVisible: (id, isActive) =>
    api.patch(`/course-list/${id}/visibility`, { isActive }),

  // Course types and certifications
  getOptions: () => api.get('/course-list/options'),
  addOption: (kind, name) => api.post('/course-list/options', { kind, name }),
  setOptionVisible: (id, isActive) =>
    api.patch(`/course-list/options/${id}/visibility`, { isActive }),
  deleteOption: (id) => api.delete(`/course-list/options/${id}`),
};

export const getErrorMessage = (error) =>
  error.response?.data?.message || 'Could not reach the server. Try again.';

export default courseListAPI;
