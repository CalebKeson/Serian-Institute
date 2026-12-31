// src/utils/days.js
// Days as plain text, such as "2026-11-04". Attendance and events belong to a day,
// not a moment, so they are compared this way whatever the time on the device.

const pad = (number) => String(number).padStart(2, '0');

export const toDay = (year, month, day) => {
  const date = new Date(year, month - 1, day);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const split = (day) => day.split('-').map(Number);

export const getToday = () => {
  const now = new Date();
  return toDay(now.getFullYear(), now.getMonth() + 1, now.getDate());
};

/** The day of a date the server sent */
export const getDay = (date) => (date ? String(date).slice(0, 10) : '');

export const addDays = (day, count) => {
  const [year, month, date] = split(day);
  return toDay(year, month, date + count);
};

/** A day in words. `options` are those of toLocaleDateString. */
export const nameDay = (day, options = { year: 'numeric', month: 'short', day: 'numeric' }) => {
  if (!day) return '';
  const [year, month, date] = split(getDay(day));
  return new Date(year, month - 1, date).toLocaleDateString('en-US', options);
};

export const LONG_DAY = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };

/** Such as "2:30 PM", from "14:30" */
export const nameTime = (time) => {
  if (!time) return '';
  const [hour, minute] = time.split(':').map(Number);
  return `${hour % 12 || 12}:${pad(minute)} ${hour < 12 ? 'AM' : 'PM'}`;
};
