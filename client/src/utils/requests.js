// src/utils/requests.js
// The wording of the visitor requests and online enquiries.

const GREEN = 'bg-green-100 text-green-800';
const BLUE = 'bg-blue-100 text-blue-800';
const ORANGE = 'bg-orange-100 text-orange-800';
const RED = 'bg-red-100 text-red-800';
const GREY = 'bg-gray-100 text-gray-700';

const STATUS = {
  pending: { label: 'Waiting', color: 'bg-yellow-100 text-yellow-800' },
  'in-progress': { label: 'In progress', color: BLUE },
  completed: { label: 'Done', color: GREEN },
  cancelled: { label: 'Cancelled', color: GREY }
};
export const STATUSES = Object.entries(STATUS).map(([key, { label }]) => [key, label]);
export const getRequestStatus = (status) => STATUS[status] || STATUS.pending;

const PRIORITY = {
  low: { label: 'Low', color: GREY },
  medium: { label: 'Normal', color: BLUE },
  high: { label: 'High', color: ORANGE },
  urgent: { label: 'Urgent', color: RED }
};
export const PRIORITIES = Object.entries(PRIORITY).map(([key, { label }]) => [key, label]);
export const getPriority = (priority) => PRIORITY[priority] || PRIORITY.medium;

const same = (values) => values.map(value => [value, value]);
export const PURPOSES = [['Admission Inquiry', 'Joining a course'], ['Fee Payment', 'Paying fees'], ['Document Submission', 'Bringing documents'], ['Meeting Staff', 'Meeting a member of staff'], ['Complaint', 'Complaint'], ['Other', 'Something else']];
export const getPurpose = (key) => PURPOSES.find(([purpose]) => purpose === key)?.[1] || key;
export const DEPARTMENTS = same(['Admissions', 'Accounts', 'Administration', 'Academic', 'Library', 'Sports', 'Maintenance', 'Other']);

const ENQUIRY_TYPES = {
  course_inquiry: 'Courses',
  admission_inquiry: 'Admission',
  fee_inquiry: 'Fees',
  general_inquiry: 'General',
  complaint: 'Complaint',
  feedback: 'Feedback',
  other: 'Other'
};
export const getEnquiryType = (type) => ENQUIRY_TYPES[type] || 'General';

/** How they found the website */
export const SOURCES = [
  ['google', 'Google'], ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'],
  ['linkedin', 'LinkedIn'], ['twitter', 'X (Twitter)'], ['referral', 'Another website'],
  ['advertisement', 'An advert'], ['direct', 'Came straight to it'], ['other', 'Other']
];
export const getSourceName = (key) => SOURCES.find(([source]) => source === key)?.[1] || 'Not known';

/** Such as "Other (whatsapp)" when a link named a source that is not in the list */
export const getFullSource = ({ source, sourceOther }) =>
  (source === 'other' && sourceOther ? `Other (${sourceOther})` : getSourceName(source));
