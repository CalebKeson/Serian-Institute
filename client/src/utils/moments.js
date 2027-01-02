// src/utils/moments.js
// Moments in time, shown by the clock of the person looking.

/** Such as "Jan 2, 2027, 2:30 PM" */
export const nameMoment = (date) => (date
  ? new Date(date).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  : '');

/** Such as "5 min ago", and the date once a week has passed */
export const nameAgo = (date) => {
  const minutes = Math.floor((Date.now() - new Date(date)) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  const days = Math.floor(minutes / 1440);
  if (days < 7) return days === 1 ? 'Yesterday' : `${days} days ago`;
  return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};
