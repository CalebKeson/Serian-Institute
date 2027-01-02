// src/utils/referrers.js
// The wording of the referrer pages.

export const TYPES = [
  ['employee', 'Member of staff'], ['agent', 'Agent'], ['student', 'Student'], ['social_media', 'Social media'],
  ['advertisement', 'Advert'], ['walk_in', 'Walk-in'], ['other', 'Other']
];
export const getType = (key) => TYPES.find(([type]) => type === key)?.[1] || 'Other';

export const nameStudents = (count) => `${count.toLocaleString()} student${count === 1 ? '' : 's'}`;
