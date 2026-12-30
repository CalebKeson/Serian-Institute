// Helpers for one payment shared between several students or courses

let nextKey = 1;
export const newSplitLine = () => ({ key: nextKey++, studentId: '', courseId: '', amount: '' });

// What is still to be shared out. Below zero means too much has been.
export const amountLeftToShare = (total, firstAmount, lines) =>
  [firstAmount, ...lines.map(l => l.amount)].reduce((left, a) => left - (Number(a) || 0), Number(total) || 0);
