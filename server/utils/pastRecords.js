// Records from before the system was in use are entered with their real dates.
// Nobody needs a notification about something that happened long ago.

const PAST_AFTER_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const TIMEZONE = 'Africa/Nairobi';

// The calendar day in Kenya, such as 2025-03-14
export const dayOf = (date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(date);

export const isPastRecord = (date) =>
  Boolean(date) && Date.now() - new Date(date).getTime() > PAST_AFTER_DAYS * DAY;

// Whether an intake began long enough ago, counting from the end of its month
export const isPastIntake = ({ intakeMonth, intakeYear }) =>
  isPastRecord(new Date(Date.UTC(Number(intakeYear), MONTHS.indexOf(intakeMonth) + 1, 1)));

// Whether the month an intake starts in is over, in Kenya
export const hasIntakePassed = ({ intakeMonth, intakeYear }) => {
  return MONTHS.includes(intakeMonth) && getIntakeStart({ intakeMonth, intakeYear }) < dayOf(new Date()).slice(0, 7);
};

// The month an intake starts in, such as 2025-04
export const getIntakeStart = ({ intakeMonth, intakeYear }) =>
  `${intakeYear}-${String(MONTHS.indexOf(intakeMonth) + 1).padStart(2, '0')}`;

// Whether a course has run its full length, counting from the start of its intake
// month. Courses without a fixed length, such as "Negotiable", never count.
export const hasCourseFinished = ({ intakeMonth, intakeYear, duration }) => {
  const [, length, unit] = /^(\d+)\s*(week|month|year)s?$/i.exec(duration?.trim() || '') || [];
  if (!length) return false;
  const months = { month: 1, year: 12 }[unit.toLowerCase()] || 0;
  const end = new Date(Date.UTC(
    Number(intakeYear),
    MONTHS.indexOf(intakeMonth) + Number(length) * months,
    1 + (months ? 0 : Number(length) * 7)
  ));
  return end.toISOString().slice(0, 10) <= dayOf(new Date());
};

/**
 * Check the day something happened. Left out, it is now.
 * @returns {Object} - { error } or { date }
 */
export const readPastDate = (value, label, { notBefore, notBeforeLabel } = {}) => {
  const now = new Date();
  if (!value) return { date: now };

  const date = new Date(value);
  if (isNaN(date)) return { error: `${label} is not a valid date` };
  if (dayOf(date) > dayOf(now)) return { error: `${label} cannot be in the future` };
  if (notBefore && dayOf(date) < dayOf(notBefore)) {
    return { error: `${label} cannot be before ${notBeforeLabel}` };
  }
  return { date: dayOf(date) === dayOf(now) ? now : date };
};
