// Records from before the system was in use are entered with their real dates.
// Nobody needs a notification about something that happened long ago.

const PAST_AFTER_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

// The calendar day in Kenya, such as 2025-03-14
const dayOf = (date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' }).format(date);

export const isPastRecord = (date) =>
  Boolean(date) && Date.now() - new Date(date).getTime() > PAST_AFTER_DAYS * DAY;

// Whether an intake began long enough ago, counting from the end of its month
export const isPastIntake = ({ intakeMonth, intakeYear }) =>
  isPastRecord(new Date(Date.UTC(Number(intakeYear), MONTHS.indexOf(intakeMonth) + 1, 1)));

// Whether the month an intake starts in is over, in Kenya
export const hasIntakePassed = ({ intakeMonth, intakeYear }) => {
  const month = String(MONTHS.indexOf(intakeMonth) + 1).padStart(2, '0');
  return month !== '00' && `${intakeYear}-${month}` < dayOf(new Date()).slice(0, 7);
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
