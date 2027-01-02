// src/services/publicAPI.js
// For the website, where nobody is signed in.
import api from './api';

export const publicAPI = {
  getCourses: async () => (await api.get('/public/courses')).data.data,
  checkCertificate: async (id) => (await api.get(`/public/certificates/${encodeURIComponent(id)}`)).data.data
};
