// Records from before the system was in use are entered with their real dates.
// The server sends no notifications for anything this old; the same limit is in
// server/utils/pastRecords.js.
const PAST_AFTER_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

export const OLD_RECORD_NOTE = 'This date is over 30 days ago, so nobody will be notified.';

// Today's date where the user is, as a date field wants it (2026-12-30)
export const today = () => new Date().toLocaleDateString('en-CA');

// A saved date as a date field wants it
export const toDateField = (date) => (date ? new Date(date).toLocaleDateString('en-CA') : '');

export const isPastRecord = (date) =>
  Boolean(date) && Date.now() - new Date(date).getTime() > PAST_AFTER_DAYS * DAY;

// Whether the month an intake starts in is over
export const hasIntakePassed = ({ intakeMonth, intakeYear }) => {
  const start = new Date(`${intakeMonth} 1, ${intakeYear}`);
  if (isNaN(start)) return false;
  const now = new Date();
  return start < new Date(now.getFullYear(), now.getMonth(), 1);
};

// How a student's time on a course can end, and what to call the date
export const OUTCOMES = {
  completed: { label: 'Completed', dateLabel: 'Date completed', data: { status: 'completed' } },
  discontinued: {
    label: 'Discontinued (student stopped)',
    dateLabel: 'Date they stopped',
    data: { status: 'dropped', leftReason: 'discontinued' }
  },
  terminated: {
    label: 'Terminated (by the college)',
    dateLabel: 'Date terminated',
    data: { status: 'dropped', leftReason: 'terminated' }
  }
};
