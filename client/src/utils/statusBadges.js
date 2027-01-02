// src/utils/statusBadges.js
// The wording and colour of each status, for <Badge>.

const GREEN = 'bg-green-100 text-green-800';
const BLUE = 'bg-blue-100 text-blue-800';
const ORANGE = 'bg-orange-100 text-orange-800';
const RED = 'bg-red-100 text-red-800';
const GREY = 'bg-gray-100 text-gray-700';
const PURPLE = 'bg-purple-100 text-purple-800';

const STUDENT = {
  active: { label: 'Active', color: GREEN },
  inactive: { label: 'Inactive', color: GREY },
  suspended: { label: 'Suspended', color: RED },
  graduated: { label: 'Graduated', color: PURPLE }
};

const COURSE = {
  active: { label: 'Active', color: GREEN },
  inactive: { label: 'Inactive', color: GREY },
  completed: { label: 'Completed', color: BLUE },
  cancelled: { label: 'Cancelled', color: RED }
};

const TRAINING = {
  Enrolled: GREEN,
  Completed: BLUE,
  Waitlisted: 'bg-yellow-100 text-yellow-800',
  Terminated: RED,
  Discontinued: ORANGE
};

export const getStudentStatus = (status) => STUDENT[status] || STUDENT.inactive;
export const getCourseStatus = (status) => COURSE[status] || COURSE.inactive;

/** For what getTrainingStatus returns */
export const getTrainingBadge = (label) => ({ label, color: TRAINING[label] || GREY });

/** For one enrollment. Someone dropped before reasons were kept counts as discontinued. */
export const getEnrollmentBadge = ({ status, leftReason }) => getTrainingBadge({
  completed: 'Completed',
  waitlisted: 'Waitlisted',
  dropped: leftReason === 'terminated' ? 'Terminated' : 'Discontinued'
}[status] || 'Enrolled');

const INSTRUCTOR = {
  active: { label: 'Active', color: GREEN },
  inactive: { label: 'Inactive', color: GREY },
  on_leave: { label: 'On leave', color: ORANGE },
  terminated: { label: 'Terminated', color: RED },
  retired: { label: 'Retired', color: PURPLE }
};

const SALARY = {
  pending: { label: 'Not paid', color: RED },
  partial: { label: 'Part paid', color: ORANGE },
  paid: { label: 'Paid', color: GREEN }
};

const TEACHING = {
  available: { label: 'Can take more courses', color: BLUE },
  fully_assigned: { label: 'Fully assigned', color: ORANGE },
  on_break: { label: 'On a break', color: GREY }
};

export const getInstructorStatus = (status) => INSTRUCTOR[status] || INSTRUCTOR.inactive;
/** Such as "October 2026", the way salary payments name their month */
export const nameMonth = (date = new Date()) => date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

/** Whether an instructor has had this month's salary */
export const getSalaryStatus = ({ salary, salaryPayments = [] }) => {
  const paid = salaryPayments.filter(payment => payment.paidForMonth === nameMonth()).reduce((sum, payment) => sum + payment.amount, 0);
  return SALARY[!paid ? 'pending' : paid < salary ? 'partial' : 'paid'];
};
export const getTeachingStatus = (status) => TEACHING[status] || TEACHING.available;
