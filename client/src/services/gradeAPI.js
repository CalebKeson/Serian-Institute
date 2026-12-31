// src/services/gradeAPI.js
import api from './api';

const LIMIT = 1000; // every grade, so that the totals cover them all

export const gradeAPI = {
  getCourseGrades: (courseId) => api.get(`/grades/course/${courseId}`, { params: { limit: LIMIT } }),

  getStudentGrades: (studentId) => api.get(`/grades/student/${studentId}`, { params: { limit: LIMIT } }),

  /** The signed-in student's published grades */
  getMyGrades: () => api.get('/grades/mine'),

  createGrade: (grade) => api.post('/grades', grade),

  updateGrade: (id, changes) => api.put(`/grades/${id}`, changes),

  deleteGrade: (id) => api.delete(`/grades/${id}`),

  /** Lets students see these grades */
  publishGrades: (courseId, ids) => api.post(`/grades/publish/${courseId}`, { assessmentIds: ids })
};
