// backend/services/admissionNumberService.js - COMPLETE FIXED VERSION

import Enrollment from '../models/enrollment.model.js';
import Course from '../models/course.model.js';
import { ADMISSION_NUMBER_FORMAT } from '../utils/admissionNumbers.js';

// ============ HELPER FUNCTIONS (Define FIRST before exports) ============

/**
 * Format admission number from components
 * @param {string} courseCode - Course code (e.g., PLB)
 * @param {number} sequenceNumber - Sequence number (e.g., 1)
 * @param {number} year - Year the student enrolled (e.g., 2025)
 * @returns {string} - Formatted admission number
 */
export const formatAdmissionNumber = (courseCode, sequenceNumber, year) =>
  `SBTC/${courseCode}/${String(sequenceNumber).padStart(3, '0')}/${year}`;

/**
 * Parse admission number into its components
 * @param {string} admissionNumber - Format: SBTC/PLB/001/2025
 * @returns {Object} - { courseCode, sequenceNumber, year }
 */
export const parseAdmissionNumber = (admissionNumber) => {
  if (!ADMISSION_NUMBER_FORMAT.test(admissionNumber)) {
    throw new Error('Invalid admission number format');
  }
  const [, courseCode, sequence, year] = admissionNumber.split('/');
  return { courseCode, sequenceNumber: Number(sequence), year: Number(year) };
};

/**
 * Validate an admission number format and optionally check if it exists
 * @param {string} admissionNumber - Admission number to validate
 * @param {boolean} checkExists - Whether to check if it already exists in database
 * @returns {Promise<Object>} - { isValid, error, exists }
 */
export const validateAdmissionNumber = async (admissionNumber, checkExists = false) => {
  try {
    if (!ADMISSION_NUMBER_FORMAT.test(admissionNumber)) {
      return {
        isValid: false,
        error: 'Invalid format. It must look like SBTC/PLB/001/2025'
      };
    }

    if (checkExists) {
      const exists = await Enrollment.findOne({ admissionNumber });
      return {
        isValid: true,
        exists: !!exists,
        enrollment: exists
      };
    }
    
    return { isValid: true };
  } catch (error) {
    console.error('Error validating admission number:', error);
    return {
      isValid: false,
      error: error.message
    };
  }
};

/**
 * Next admission number for a course, such as SBTC/PLB/001/2025: the college,
 * the course code, the place in the count and the year the student enrolled.
 * Counts by course code and year, so every intake and level of a course shares
 * one sequence. Continues from the highest number issued, including students who
 * were terminated or discontinued, so a number is never reused.
 *
 * @param {string} courseId - The ID of the course
 * @param {Date} enrollmentDate - The day the student enrolled
 * @param {ClientSession} session - The enrolment's transaction, so students
 *   enrolled together each get their own number
 * @returns {Promise<string>} - Generated admission number
 */
export const generateAdmissionNumber = async (courseId, enrollmentDate, session = null) => {
  const course = await Course.findById(courseId).session(session);
  if (!course) {
    throw new Error('Course not found');
  }

  const year = Number(
    new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Africa/Nairobi' }).format(enrollmentDate)
  );
  const issued = await Enrollment.find({
    admissionNumber: { $regex: `^SBTC/${course.courseCode}/\\d+/${year}$` }
  })
    .select('admissionNumber')
    .session(session)
    .lean();

  const last = Math.max(0, ...issued.map(e => parseAdmissionNumber(e.admissionNumber).sequenceNumber));
  return formatAdmissionNumber(course.courseCode, last + 1, year);
};

/**
 * Get all admission numbers for a specific student, whatever became of the enrolment
 * 
 * @param {string} studentId - The student ID
 * @returns {Promise<Array>} - List of admission numbers with course details
 */
export const getStudentAdmissionNumbers = async (studentId) => {
  const enrollments = await Enrollment.find({ student: studentId })
    .sort({ enrollmentDate: 1 })
    .populate('course', 'courseCode name')
    .select('admissionNumber course status leftReason enrollmentDate completedDate');

  return enrollments.map(enrollment => ({
    admissionNumber: enrollment.admissionNumber,
    course: enrollment.course?._id,
    courseCode: enrollment.course?.courseCode,
    courseName: enrollment.course?.name,
    status: enrollment.status,
    leftReason: enrollment.leftReason,
    enrollmentDate: enrollment.enrollmentDate,
    completedAt: enrollment.completedDate
  }));
};

/**
 * Check if a student has any admission numbers (including completed)
 * 
 * @param {string} studentId - The student ID
 * @param {boolean} includeCompleted - Whether to include completed/graduated enrollments
 * @returns {Promise<boolean>} - True if student has at least one enrollment
 */
export const hasAnyAdmissionNumber = async (studentId, includeCompleted = true) => {
  try {
    const statusQuery = includeCompleted 
      ? { $in: ['enrolled', 'completed', 'graduated'] }
      : 'enrolled';
    
    const count = await Enrollment.countDocuments({
      student: studentId,
      status: statusQuery
    });
    return count > 0;
  } catch (error) {
    console.error('Error checking admission numbers:', error);
    return false;
  }
};

/**
 * Get enrollment statistics for a course
 * 
 * @param {string} courseId - The course ID
 * @returns {Promise<Object>} - Statistics about enrollments
 */
export const getCourseEnrollmentStats = async (courseId) => {
  try {
    const course = await Course.findById(courseId);
    if (!course) {
      throw new Error('Course not found');
    }
    
    const totalEnrollments = await Enrollment.countDocuments({ 
      course: courseId,
      status: { $in: ['enrolled', 'completed', 'graduated'] }
    });
    
    const completedEnrollments = await Enrollment.countDocuments({
      course: courseId,
      status: 'completed'
    });
    
    const graduatedEnrollments = await Enrollment.countDocuments({
      course: courseId,
      status: 'graduated'
    });
    
    const droppedEnrollments = await Enrollment.countDocuments({
      course: courseId,
      status: 'dropped'
    });
    
    const activeEnrollments = await Enrollment.countDocuments({
      course: courseId,
      status: 'enrolled'
    });
    
    return {
      courseCode: course.courseCode,
      courseName: course.name,
      totalEnrolled: totalEnrollments,
      completed: completedEnrollments,
      graduated: graduatedEnrollments,
      dropped: droppedEnrollments,
      activeEnrollments,
      capacity: course.maxStudents,
      availableSpots: Math.max(0, course.maxStudents - activeEnrollments),
      isFull: activeEnrollments >= course.maxStudents
    };
  } catch (error) {
    console.error('Error getting course enrollment stats:', error);
    throw error;
  }
};

// Default export
export default {
  generateAdmissionNumber,
  formatAdmissionNumber,
  parseAdmissionNumber,
  getStudentAdmissionNumbers,
  hasAnyAdmissionNumber,
  getCourseEnrollmentStats,
  validateAdmissionNumber
};