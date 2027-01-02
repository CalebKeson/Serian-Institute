// src/utils/years.js

const FIRST_YEAR = 2025; // when the college opened

/** Every year the college has been open, the present one first */
export const YEARS = Array.from({ length: new Date().getFullYear() - FIRST_YEAR + 1 }, (_, i) => String(new Date().getFullYear() - i));
