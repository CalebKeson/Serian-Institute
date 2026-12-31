// src/utils/formatDay.js

/** Such as "Nov 4, 2026", or `missing` when there is no date */
export const formatDay = (date, missing = 'Not given') => (date
  ? new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  : missing);
