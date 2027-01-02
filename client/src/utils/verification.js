// src/utils/verification.js

/** An admission number as it is written in a web address: SBTC/CP/001/2025 as SBTC-CP-001-2025 */
export const createVerificationId = (number) => number.trim().replace(/\//g, '-').replace(/\s+/g, '').toUpperCase();
