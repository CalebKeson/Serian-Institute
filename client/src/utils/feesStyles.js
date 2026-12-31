// src/utils/feesStyles.js
// The look shared by the pages of the system, the same as the dashboard's.

export const PAGE = 'p-4 sm:p-6 lg:p-8 space-y-5';
export const CARD = 'bg-white rounded-2xl border border-gray-200 shadow-sm min-w-0';

const BUTTON = 'inline-flex items-center justify-center h-10 px-4 rounded-lg text-sm font-medium whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed';
export const PRIMARY = `${BUTTON} text-white bg-blue-600 not-disabled:hover:bg-blue-700 shadow-sm`;
export const SECONDARY = `${BUTTON} text-gray-700 bg-white border border-gray-300 not-disabled:hover:bg-gray-50`;
export const DANGER = `${BUTTON} text-white bg-red-600 not-disabled:hover:bg-red-700 shadow-sm`;
export const ICON_BUTTON = 'inline-flex items-center justify-center h-9 w-9 rounded-lg text-gray-500 not-disabled:hover:bg-blue-50 not-disabled:hover:text-blue-700 disabled:opacity-40 disabled:cursor-not-allowed';

const FOCUS = 'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500';
export const SELECT = `h-10 max-w-full pl-3 pr-8 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 ${FOCUS}`;
export const INPUT = `w-full h-10 px-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 ${FOCUS}`;
export const LABEL = 'block text-sm font-medium text-gray-700 mb-1.5';

export const TABLE = 'min-w-full text-sm';
export const TH = 'px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap';
export const TD = 'px-4 py-3 align-middle';
