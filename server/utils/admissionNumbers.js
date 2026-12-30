// A student has one admission number for each course they enrolled in, such as
// SBTC/PLB/001/2025. They are kept on the student as
// admissionNumbers: [{ course, admissionNumber }], added when they are enrolled.

export const ADMISSION_NUMBER_FORMAT = /^SBTC\/[A-Z]{2,4}\/\d{3,}\/\d{4}$/;

export const NOT_ENROLLED = 'Not enrolled yet';

// The student's number for one course, or all their numbers when no course is given
export const getAdmissionNumber = (student, course = null) => {
  const numbers = student?.admissionNumbers || [];
  if (!course) return numbers.map(n => n.admissionNumber).join(', ') || NOT_ENROLLED;

  const courseId = String(course._id || course);
  return numbers.find(n => String(n.course) === courseId)?.admissionNumber || NOT_ENROLLED;
};
