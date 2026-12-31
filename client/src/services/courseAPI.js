import api from './api';

export const courseAPI = {
  // Get all courses with pagination and filters
  getCourses: (params = {}) => {
    const { 
      page = 1, 
      limit = 10, 
      search = '', 
      courseType = '', 
      intakeMonth = '', 
      status = '', 
      instructor = '' 
    } = params;
    
    return api.get('/courses', {
      params: { 
        page, 
        limit, 
        search, 
        courseType, 
        intakeMonth, 
        status, 
        instructor 
      }
    });
  },

  // Get course count for sidebar
  // Every intake's course, month and year
  getIntakes: () => {
    return api.get('/courses/intakes');
  },

  getCourseCount: () => {
    return api.get('/courses/count');
  },

  // Get single course by ID
  getCourse: (id) => {
    return api.get(`/courses/${id}`);
  },

  // Open an intake of a course from the course list
  createCourse: (courseData) => api.post('/courses', courseData),

  // Update an intake
  updateCourse: (id, courseData) => api.put(`/courses/${id}`, courseData),

  // Delete course
  deleteCourse: (id) => {
    return api.delete(`/courses/${id}`);
  },

  // Enroll student in course (legacy - use enrollmentAPI instead)
  enrollStudent: (courseId, studentId) => {
    return api.post(`/courses/${courseId}/enroll`, { studentId });
  },

  // Remove student from course (legacy - use enrollmentAPI instead)
  removeStudent: (courseId, studentId) => {
    return api.delete(`/courses/${courseId}/enroll`, { data: { studentId } });
  },

  // Get enrolled students for a course
  getEnrolledStudents: (courseId) => {
    return api.get(`/courses/${courseId}/students`);
  },

  // Get available instructors for course creation
  getAvailableInstructors: () => {
    return api.get('/courses/instructors/available');
  },

  // Get course statistics
  getCourseStats: () => {
    return api.get('/courses/stats/overview');
  },

  // ============= PAYMENT-RELATED METHODS =============
  
  // Get course payment summary
  getCoursePaymentSummary: (courseId) => {
    return api.get(`/courses/${courseId}/payments/summary`);
  },

  // Get all students payment status for a course
  getCourseStudentsPaymentStatus: (courseId, params = {}) => {
    const { status, search } = params;
    return api.get(`/courses/${courseId}/payments/students`, {
      params: { status, search }
    });
  },

  // Get specific student payment details in a course
  getStudentCoursePayments: (courseId, studentId) => {
    return api.get(`/courses/${courseId}/students/${studentId}/payments`);
  },

  // Export course payment report
  exportCoursePaymentReport: (courseId, params = {}) => {
    const { format = 'csv' } = params;
    return api.get(`/courses/${courseId}/payments/export`, { 
      params: { format },
      responseType: 'blob' 
    });
  }
};

export default courseAPI;