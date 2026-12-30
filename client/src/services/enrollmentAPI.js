// frontend/src/services/enrollmentAPI.js - COMPLETE FIXED VERSION

import api from "./api";

export const enrollmentAPI = {
  // Enroll a student in a course
  // details can hold an earlier enrollmentDate, and agreedFee with feeReason
  enrollStudent: async (courseId, studentId, notes = "", details = {}) => {
    try {
      const response = await api.post("/enrollments", {
        ...details,
        studentId,
        courseId,
        notes,
      });

      console.log("Enroll API response:", response.data);

      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    } catch (error) {
      console.error("Enrollment API error:", error);
      const errorMessage =
        error.response?.data?.message || "Failed to enroll student";
      return {
        success: false,
        message: errorMessage,
        error: error.response?.data,
      };
    }
  },

  // Give a student a different fee for a course. agreedFee null puts the normal one back.
  updateCourseFee: async ({ studentId, courseId, agreedFee, feeReason }) => {
    try {
      const response = await api.put("/enrollments/fee", {
        studentId,
        courseId,
        agreedFee,
        feeReason,
      });
      return { success: true, data: response.data.data };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || "Failed to change the fee",
      };
    }
  },

  // Remove student from course
  removeStudent: async (courseId, studentId) => {
    try {
      const response = await api.delete("/enrollments", {
        data: {
          courseId: courseId.toString(),
          studentId: studentId.toString(),
        },
      });

      return {
        success: true,
        data: response.data.data,
        message: response.data.message || "Student removed successfully",
      };
    } catch (error) {
      console.error("Remove enrollment API error:", {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to remove student";

      return {
        success: false,
        message: errorMessage,
        error: error.response?.data,
      };
    }
  },

  // Get enrollments for a course
  getCourseEnrollments: async (courseId, status = "enrolled") => {
    try {
      const response = await api.get(`/enrollments/course/${courseId}`, {
        params: { status },
      });

      console.log("Get course enrollments response:", response.data);

      // Ensure we always return an array
      const enrollments = response.data.data?.enrollments || response.data.data || [];
      
      return {
        success: true,
        data: enrollments,
        count: enrollments.length,
        stats: response.data.data?.stats || null
      };
    } catch (error) {
      console.error("Get course enrollments API error:", error);
      const errorMessage =
        error.response?.data?.message || "Failed to fetch course enrollments";
      return { success: false, message: errorMessage, data: [] };
    }
  },

  // Get enrollments for a student
  getStudentEnrollments: async (studentId, status = "enrolled") => {
    try {
      const response = await api.get(`/enrollments/student/${studentId}`, {
        params: { status },
      });

      console.log("Get student enrollments response:", response.data);

      const enrollments = response.data.data?.enrollments || response.data.data || [];
      
      return {
        success: true,
        data: enrollments,
        count: enrollments.length,
        admissionNumbers: response.data.data?.admissionNumbers || []
      };
    } catch (error) {
      console.error("Get student enrollments API error:", error);
      const errorMessage =
        error.response?.data?.message || "Failed to fetch student enrollments";
      return { success: false, message: errorMessage, data: [] };
    }
  },

  // Bulk enroll students
  bulkEnrollStudents: async (courseId, studentIds, notes = "") => {
    try {
      const response = await api.post("/enrollments/bulk", {
        courseId,
        studentIds,
        notes,
      });

      return {
        success: true,
        data: response.data.data,
        message: response.data.message,
      };
    } catch (error) {
      console.error("Bulk enroll API error:", error);
      const errorMessage =
        error.response?.data?.message || "Failed to bulk enroll students";
      return { success: false, message: errorMessage };
    }
  },

  // Update enrollment status
  updateEnrollment: async (enrollmentId, data) => {
    try {
      const response = await api.put(`/enrollments/${enrollmentId}`, data);

      return {
        success: true,
        data: response.data.data,
        message: response.data.message || "Enrollment updated successfully",
      };
    } catch (error) {
      console.error("Update enrollment API error:", {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
        enrollmentId,
      });

      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to update enrollment";

      return {
        success: false,
        message: errorMessage,
        error: error.response?.data,
      };
    }
  },

  // Get available students for enrollment
  getAvailableStudents: async (courseId, search = "") => {
    try {
      const response = await api.get(`/students/available/${courseId}`, {
        params: { search },
      });

      return {
        success: true,
        data: response.data.data || [],
        count: response.data.count || 0,
      };
    } catch (error) {
      console.error("Get available students API error:", error);
      const errorMessage =
        error.response?.data?.message || "Failed to fetch available students";
      return { success: false, message: errorMessage, data: [] };
    }
  },

  // Get enrollment statistics
  getEnrollmentStats: async () => {
    try {
      const response = await api.get("/enrollments/stats");
      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      console.error("Get enrollment stats API error:", error);
      const errorMessage =
        error.response?.data?.message || "Failed to fetch enrollment statistics";
      return { success: false, message: errorMessage };
    }
  },

  // Get enrollment count (for sidebar)
  getEnrollmentCount: async () => {
    try {
      const response = await api.get("/enrollments/count");
      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      console.error("Get enrollment count error:", error);
      return { success: false, message: error.message };
    }
  },

  // Validate an admission number format and check if it exists
  validateAdmissionNumber: async (admissionNumber) => {
    try {
      const response = await api.get(`/enrollments/validate-admission-number/${admissionNumber}`);
      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      console.error("Validate admission number API error:", error);
      const errorMessage = error.response?.data?.message || "Failed to validate admission number";
      return { success: false, message: errorMessage };
    }
  },

  // Get enrollment details by admission number
  getEnrollmentByAdmissionNumber: async (admissionNumber) => {
    try {
      const response = await api.get(`/enrollments/admission-number/${admissionNumber}`);
      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      console.error("Get enrollment by admission number API error:", error);
      const errorMessage = error.response?.data?.message || "Enrollment not found";
      return { success: false, message: errorMessage };
    }
  },

  // Get active enrollment count for sidebar (role-based)
  getActiveEnrollmentCount: async () => {
    try {
      const response = await api.get("/enrollments/count/active");
      return {
        success: true,
        count: response.data.data?.count || 0,
      };
    } catch (error) {
      console.error("Get active enrollment count error:", error);
      return { success: false, count: 0 };
    }
  },

  // Get all admission numbers for a student
  getStudentAdmissionNumbers: async (studentId) => {
    try {
      const response = await api.get(`/enrollments/student/${studentId}/admission-numbers`);
      return {
        success: true,
        data: response.data.data || [],
      };
    } catch (error) {
      console.error("Get student admission numbers error:", error);
      return { success: false, data: [] };
    }
  }
};

export default enrollmentAPI;