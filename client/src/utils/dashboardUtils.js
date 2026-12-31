// src/utils/dashboardUtils.js

/** 2026-04 as "Apr", or "Apr 26" when months of several years are shown */
export const getMonthLabel = (month, showYear) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', {
    month: 'short', timeZone: 'UTC', ...(showYear && { year: '2-digit' })
  });

/**
 * Every month of the period, with 0 for those without a record.
 * A year stops at the present month, and all time begins at the first record.
 */
export const fillMonths = (rows, year, key) => {
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const isAll = year === 'all';
  const first = isAll ? rows[0]?.month : `${year}-01`;
  if (!first) return [];
  const latest = rows[rows.length - 1]?.month || first;
  const present = isAll || thisMonth < `${year}-12` ? thisMonth : `${year}-12`;
  const last = latest > present ? latest : present;

  const byMonth = new Map(rows.map(row => [row.month, row]));
  const months = [];
  let [y, m] = first.split('-').map(Number);
  for (let month = first; month <= last;) {
    months.push({ ...byMonth.get(month), month, label: getMonthLabel(month, isAll), [key]: byMonth.get(month)?.[key] || 0 });
    m += 1;
    if (m > 12) { m = 1; y += 1; }
    month = `${y}-${String(m).padStart(2, '0')}`;
  }
  return months;
};

/** The largest `limit` rows, with the rest added together as "Others" */
export const foldRest = (rows, limit, name) => {
  if (rows.length <= limit) return rows;
  const rest = rows.slice(limit - 1);
  return [...rows.slice(0, limit - 1), {
    [name]: `${rest.length} others`,
    total: rest.reduce((sum, row) => sum + row.total, 0),
    count: rest.reduce((sum, row) => sum + row.count, 0)
  }];
};
