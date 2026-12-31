// src/utils/chartColors.js
// Chart colours, light and dark: the values are in dark.css. Colours used side
// by side are chosen so that colour-blind readers can tell them apart.

export const BLUE = 'var(--chart-blue)';
export const ORANGE = 'var(--chart-orange)';
export const GREEN = 'var(--chart-green)';
export const VIOLET = 'var(--chart-violet)';
export const GREY = 'var(--chart-grey)';

export const METHOD_COLORS = {
  mpesa: 'var(--method-mpesa)',
  cooperative_bank: 'var(--method-cooperative)',
  family_bank: 'var(--method-family)',
  cash: 'var(--method-cash)',
  bank_transfer: 'var(--method-transfer)',
  other: 'var(--method-other)'
};

export const TICK = { fontSize: 12, fill: 'var(--chart-text)' };
export const STRONG = 'var(--chart-strong)';
export const AXIS = { stroke: 'var(--chart-axis)' };
export const GRID = 'var(--chart-grid)';
export const HOVER = 'var(--chart-hover)';
export const SURFACE = 'var(--chart-surface)'; // the card behind the chart
