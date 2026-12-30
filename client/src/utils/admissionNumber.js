// A student gets one admission number for each course they are enrolled in,
// such as SBTC/PLB/001/2025. The server sends them on the student as
// admissionNumbers: [{ course, admissionNumber }].

export const NOT_ENROLLED = 'Not enrolled yet';

/**
 * The student's number for one course, or all their numbers when no course is given
 * @param {object} student - Anything with admissionNumbers
 * @param {object|string} course - The course, or its id
 */
export const getAdmissionNumber = (student, course = null) => {
  const numbers = student?.admissionNumbers || [];
  if (!course) return numbers.map(n => n.admissionNumber).join(', ') || NOT_ENROLLED;

  const courseId = course._id || course;
  return numbers.find(n => (n.course?._id || n.course) === courseId)?.admissionNumber || NOT_ENROLLED;
};

/**
 * The day the student joined their first course, or undefined if not enrolled yet.
 * Their own enrollmentDate is only the day they were added to the system.
 */
export const getJoinedOn = (student) =>
  (student?.admissionNumbers || []).map(n => n.enrollmentDate).filter(Boolean).sort()[0];

/**
 * Where the student's training stands across all their courses.
 * Someone still on a course counts as Enrolled, whatever happened on the others.
 * If they are on none, a course they completed counts before one they stopped.
 */
export const getTrainingStatus = (student) => {
  const courses = student?.admissionNumbers || [];
  if (!courses.length) return 'Not Enrolled';
  if (courses.some(c => c.status === 'enrolled')) return 'Enrolled';
  if (courses.some(c => c.status === 'completed')) return 'Completed';
  return courses[courses.length - 1].leftReason === 'terminated' ? 'Terminated' : 'Discontinued';
};

/**
 * The student's number for the course a payment was for.
 * Reports send the numbers on the payment itself, other lists on payment.student.
 */
export const getPaymentAdmissionNumber = (payment) =>
  getAdmissionNumber(payment?.student?.admissionNumbers ? payment.student : payment, payment?.course);
