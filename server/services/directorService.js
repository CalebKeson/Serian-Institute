// services/directorService.js
import IncomeTransaction from '../models/incomeTransaction.model.js';
import { addUp } from '../utils/money.js';

/** What a director put in, by kind, what they got back, and what the college still owes them */
const describe = (director, rows) => {
  const get = (types) => addUp(rows.filter(row => String(row._id.director) === String(director._id) && types.includes(row._id.type || 'equity')));
  const back = (type) => addUp((director.repayments || []).filter(item => item.type === type), 'amount');
  const loans = get(['loan']);
  const repaid = back('repayment') + (director.totalRepaid || 0);
  return {
    shares: get(['equity']), loans, gifts: get(['donation']), invested: get(['equity', 'loan', 'donation']),
    repaid, dividends: back('dividend'), owed: Math.max(0, loans - repaid)
  };
};

/** Adds `money` to each director */
export const withMoney = async (directors, session = null) => {
  const rows = await IncomeTransaction.aggregate([
    { $match: { sourceType: 'director_investment', status: 'received', directorId: { $in: directors.map(director => director._id) } } },
    { $group: { _id: { director: '$directorId', type: '$investmentType' }, total: { $sum: '$amount' } } }
  ]).session(session);
  return directors.map(director => {
    const plain = director.toObject?.() || director;
    return { ...plain, money: describe(plain, rows) };
  });
};
