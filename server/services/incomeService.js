// services/incomeService.js
import IncomeSource from '../models/incomeSource.model.js';
import IncomeTransaction from '../models/incomeTransaction.model.js';
import { errorHandler } from '../utils/error.js';

// Made the first time something of the kind is recorded
const SOURCES = {
  fees: ['Student Fees', 'All student fee payments'],
  director_investment: ['Director Investments', 'Shares, loans and gifts from directors'],
  grant: ['Grants', 'Grants from government and organizations'],
  donation: ['Donations', 'Donations from individuals and organizations'],
  auxiliary: ['Auxiliary Income', 'Income from canteen, bookshop, facility rental, etc.'],
  other: ['Other Income', 'Miscellaneous income not covered elsewhere']
};

const getSource = async (type, userId, session) => {
  const found = await IncomeSource.findOne({ type }).session(session);
  if (found) return found;
  const [name, description] = SOURCES[type];
  const [made] = await IncomeSource.create([{ name, type, description, createdBy: userId }], { session });
  return made;
};

const create = async (type, details, userId, session) => {
  const source = await getSource(type, userId, session);
  const [income] = await IncomeTransaction.create([{
    ...details, incomeSource: source._id, sourceType: type, recordedBy: userId
  }], { session });
  return income;
};

// Income keeps one "bank transfer" method for all banks
const toIncomeMethod = (method) =>
  ['cooperative_bank', 'family_bank'].includes(method) ? 'bank_transfer' : method;

/** Call after a payment is corrected, or with `removed` when it is deleted */
export const syncIncomeWithPayment = async (payment, session, { removed = false } = {}) => {
  const income = await IncomeTransaction.findOne({ paymentId: payment._id }).session(session);
  if (!income) return;

  const counted = !removed && payment.status === 'completed';
  if (income.allocatedAmount > (counted ? payment.amount : 0)) {
    throw errorHandler(
      400,
      `KSh ${income.allocatedAmount.toLocaleString()} of this payment has already been used to pay an expense. Undo that expense payment first.`
    );
  }

  if (removed) {
    await income.deleteOne({ session });
    return;
  }
  income.amount = payment.amount;
  income.status = counted ? 'received' : 'cancelled';
  await income.save({ session });
};

export const createIncomeFromPayment = (payment, course, student, userId, session = null) => create('fees', {
  studentId: student._id,
  courseId: course._id,
  paymentId: payment._id,
  amount: payment.amount,
  incomeDate: payment.paymentDate,
  description: `Fee payment for ${course.name} (${course.courseCode})`,
  reference: payment.transactionId || payment.paymentReference,
  paymentMethod: toIncomeMethod(payment.paymentMethod)
}, userId, session);

/** Any income that is not a student's fees. Those come from the payment itself. */
export const createIncome = ({ sourceType, ...details }, userId, session = null) => {
  if (sourceType === 'fees') throw errorHandler(400, 'Record fees as a payment on the fees page');
  if (!SOURCES[sourceType]) throw errorHandler(400, 'Choose where the money came from');
  return create(sourceType, details, userId, session);
};
