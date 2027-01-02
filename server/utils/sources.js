// utils/sources.js
// How a visitor found the website. Links can name any source, such as
// ?utm_source=whatsapp, so one that is not known is kept as "other".

export const SOURCES = [
  'google', 'facebook', 'instagram', 'linkedin', 'tiktok',
  'twitter', 'referral', 'direct', 'advertisement', 'other'
];

/** @returns {Object} - { source } or { source: 'other', sourceOther } */
export const readSource = (source) => {
  const name = String(source || 'direct').trim().toLowerCase();
  return SOURCES.includes(name) ? { source: name } : { source: 'other', sourceOther: name.slice(0, 100) };
};
