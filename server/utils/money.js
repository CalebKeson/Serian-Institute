// utils/money.js
// What counts as money earned and spent, and the period it belongs to. Every
// money page uses these, so that their figures agree.

import { TIMEZONE } from './pastRecords.js';

/** Shares and loans from directors: money received, but not earned */
export const CAPITAL = { sourceType: 'director_investment', investmentType: { $ne: 'donation' } };

/** Income that was earned */
export const EARNED = { status: 'received', $nor: [CAPITAL] };

/** Expenses the college has agreed to. Drafts and those not approved yet do not count. */
export const SPENT = { status: { $in: ['approved', 'paid'] } };

/** From the start of the first day to the end of the last, in Kenya. Either may be left out. */
export const between = (startDate, endDate) => {
  const range = {};
  if (startDate) range.$gte = new Date(`${startDate}T00:00:00+03:00`);
  if (endDate) range.$lte = new Date(`${endDate}T23:59:59.999+03:00`);
  return range;
};

/** A query for one period of a date field, or for any date when no day is given */
export const dated = (field, startDate, endDate) => (startDate || endDate ? { [field]: between(startDate, endDate) } : {});

export const isDay = (text) => /^\d{4}-\d{2}-\d{2}$/.test(text || '') && !Number.isNaN(Date.parse(text));

/** Such as "2026-04", for a $group */
export const monthOf = (field) => ({ $dateToString: { format: '%Y-%m', date: field, timezone: TIMEZONE } });

/** The month of a date, such as "2026-04" */
export const getMonth = (date) => new Date(date).toLocaleDateString('en-CA', { timeZone: TIMEZONE }).slice(0, 7);

/** Every month from the first to the last, both such as "2026-04" */
export const listMonths = (first, last) => {
  const months = [];
  let [year, month] = first.split('-').map(Number);
  for (let key = first; key <= last;) {
    months.push(key);
    month += 1;
    if (month > 12) { month = 1; year += 1; }
    key = `${year}-${String(month).padStart(2, '0')}`;
  }
  return months;
};

const toQuarter = (month) => `${month.slice(0, 4)}-Q${Math.ceil(Number(month.slice(5)) / 3)}`;

/** The period a month belongs to: itself, or its quarter such as "2026-Q2" */
export const toPeriod = (month, groupBy) => (groupBy === 'quarter' ? toQuarter(month) : month);

export const addUp = (rows, field = 'total') => rows.reduce((sum, row) => sum + row[field], 0);

/** Adds rows together by what `getKey` gives. The largest total comes first. */
export const sumBy = (rows, getKey, extra = () => ({})) => {
  const sums = new Map();
  rows.forEach(row => {
    const key = String(getKey(row));
    const sum = sums.get(key) || { key, ...extra(row), total: 0, count: 0 };
    sums.set(key, { ...sum, total: sum.total + row.total, count: sum.count + row.count });
  });
  return [...sums.values()].sort((a, b) => b.total - a.total);
};

/** For finding `text` anywhere in a field, whatever signs it has in it */
export const contains = (text) => ({ $regex: text.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' });

/** One page of a list. Returns the rows and the page details the lists on the site use. */
export const getPage = async (Model, match, { page = 1, limit = 10, sort }, prepare = (query) => query) => {
  const size = Math.max(1, parseInt(limit) || 10);
  const current = Math.max(1, parseInt(page) || 1);
  const [rows, results] = await Promise.all([
    prepare(Model.find(match)).sort(sort).limit(size).skip((current - 1) * size),
    Model.countDocuments(match)
  ]);
  return { rows, pagination: { current, total: Math.ceil(results / size), results, limit: size } };
};

/** Such as INC-2612-0042: the highest number so far plus one, read in the same session */
export const nextNumber = async (Model, field, prefix, session) => {
  const [highest] = await Model.aggregate([{
    $group: {
      _id: null,
      number: {
        $max: { $convert: { input: { $arrayElemAt: [{ $split: [`$${field}`, '-'] }, 2] }, to: 'int', onError: 0, onNull: 0 } }
      }
    }
  }]).session(session);
  const month = getMonth(new Date()).slice(2).replace('-', '');
  return `${prefix}-${month}-${String((highest?.number || 0) + 1).padStart(4, '0')}`;
};
