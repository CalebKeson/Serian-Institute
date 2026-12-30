// The one place that decides a student's fee status for a course.
//
//   unpaid        nothing paid yet
//   partial       some paid, balance left
//   paid          cleared
//   overpaid      paid more than the fee
//   terminated    left: the college ended the training
//   discontinued  left: the student stopped
//
// When a student leaves, what they had not paid is kept as `unpaidOnLeaving`
// and is not counted as money owed.

export const LEFT_REASONS = ['terminated', 'discontinued'];

export const FEE_STATUS_LABELS = {
  unpaid: 'Not paid',
  partial: 'Balance',
  paid: 'Cleared',
  overpaid: 'Overpaid',
  terminated: 'Terminated',
  discontinued: 'Discontinued'
};

// Why the student left this course, or null if they have not left.
// Students dropped before reasons were kept count as discontinued.
export const getLeftReason = (enrollment) =>
  enrollment?.status === 'dropped' ? enrollment.leftReason || 'discontinued' : null;

export const getCourseFee = ({ price = 0, paid = 0, left = null }) => {
  const unpaid = Math.max(0, price - paid);

  let status = 'unpaid';
  if (left) status = left;
  else if (paid > price) status = 'overpaid';
  else if (paid === price) status = 'paid';
  else if (paid > 0) status = 'partial';

  return {
    status,
    balance: left ? 0 : unpaid,
    unpaidOnLeaving: left ? unpaid : 0,
    // Someone trained free of charge has nothing left to pay
    percentage: price > 0 ? Math.min(100, Math.round((paid / price) * 100)) : left ? 0 : 100
  };
};

// Check a fee the admin agreed with one student. Returns { error } or { fee, reason }.
export const readAgreedFee = ({ agreedFee, feeReason }) => {
  const fee = typeof agreedFee === 'string' && !agreedFee.trim() ? NaN : Number(agreedFee);
  if (!Number.isInteger(fee) || fee < 0) {
    return { error: 'Enter the fee this student pays, in whole shillings' };
  }
  const reason = String(feeReason || '').trim();
  if (!reason) return { error: 'Say why this student pays a different fee' };
  if (reason.length > 200) return { error: 'Keep the reason under 200 letters' };
  return { fee, reason };
};

// One status for a student across all their courses, from the course statuses
export const getOverallFeeStatus = (courses) => {
  const current = courses.filter(c => !LEFT_REASONS.includes(c.status));
  if (!current.length) return courses.length ? courses[courses.length - 1].status : 'unpaid';

  if (current.some(c => c.balance > 0)) {
    return current.some(c => c.paid > 0) ? 'partial' : 'unpaid';
  }
  return current.some(c => c.status === 'overpaid') ? 'overpaid' : 'paid';
};
