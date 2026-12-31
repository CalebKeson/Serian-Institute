// src/services/attendanceAPI.js
import api from './api';

// Every class day is marked once
const SESSION = 'full-day';

export const attendanceAPI = {
  // ============= ONE COURSE =============

  /** Everyone on the course, with their mark for the day. Those not marked have no status. */
  getCourseDay: (courseId, date) => api.get(`/attendance/course/${courseId}`, { params: { date, session: SESSION } }),

  /** details: { date, status, checkInTime, excusedReason, notes } */
  mark: (studentId, courseId, details) => api.post('/attendance', { studentId, courseId, ...details, session: SESSION }),

  updateMark: (id, details) => api.put(`/attendance/${id}`, details),

  /** marks: [{ studentId, status }] */
  markMany: (courseId, date, marks) => api.post('/attendance/bulk', { courseId, date, session: SESSION, attendanceData: marks }),

  /** params: { courseId, startDate, endDate, groupBy } */
  getReport: (params) => api.get('/attendance/reports', { params }),

  // ============= ONE STUDENT =============

  /** params: { courseId, startDate, endDate } */
  getStudentSummary: (studentId, params) => api.get(`/attendance/student/${studentId}/summary`, { params }),

  getStudentCalendar: (studentId, params) => api.get(`/attendance/student/${studentId}/calendar`, { params }),

  getStudentCourses: (studentId, params) => api.get(`/attendance/student/${studentId}/courses`, { params }),

  // ============= EVERYONE =============

  getStats: (startDate, endDate) => api.get('/attendance/stats', { params: { startDate, endDate } })
};
