// src/utils/feeReportUtils.js
// Intakes to choose from on Fee Reports, and payments added up by day, week or month.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

export const getIntakeLabel = ({ intakeMonth, intakeYear }) => `${intakeMonth} ${intakeYear}`;

const intakeOrder = ({ intakeMonth, intakeYear }) => Number(intakeYear) * 12 + MONTHS.indexOf(intakeMonth);

// Each course once, however many times it has run
export const getCourseOptions = (intakes) => {
  const courses = new Map();
  [...intakes].sort((a, b) => intakeOrder(a) - intakeOrder(b))
    .forEach(intake => courses.set(intake.listing, intake.name));
  return [...courses]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
};

// The months the chosen course has run in, or any course has; latest first
export const getIntakeOptions = (intakes, course) => {
  const matching = intakes.filter(intake => !course || intake.listing === course);
  return [...new Set(matching.sort((a, b) => intakeOrder(b) - intakeOrder(a)).map(getIntakeLabel))];
};

export const getChosenIntakeIds = (intakes, course, intakeLabel) => {
  if (!course && !intakeLabel) return '';
  return intakes
    .filter(i => (!course || i.listing === course) && (!intakeLabel || getIntakeLabel(i) === intakeLabel))
    .map(i => i._id)
    .join(',');
};

const DAY = 24 * 60 * 60 * 1000;
const format = (date, options) => date.toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });

const PERIODS = {
  day: {
    start: (date) => date,
    label: (date, showYear) => format(date, { day: 'numeric', month: 'short', ...(showYear && { year: '2-digit' }) })
  },
  week: { // Monday to Sunday
    start: (date) => new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * DAY),
    next: (date) => new Date(date.getTime() + 7 * DAY),
    label: (date, showYear) => {
      const end = new Date(date.getTime() + 6 * DAY);
      const sameMonth = date.getUTCMonth() === end.getUTCMonth();
      return `${format(date, { day: 'numeric', ...(!sameMonth && { month: 'short' }) })} – ${
        format(end, { day: 'numeric', month: 'short', ...(showYear && { year: '2-digit' }) })}`;
    }
  },
  month: {
    start: (date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)),
    next: (date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1)),
    label: (date) => format(date, { month: 'short', year: 'numeric' })
  }
};

/**
 * The amount collected in each day, week or month. `byDay` is [{ _id: 'YYYY-MM-DD', total, count }],
 * earliest first. Weeks and months without a payment are included as 0.
 */
export const groupCollections = (byDay, groupBy) => {
  if (!byDay?.length) return [];
  const { start, next, label } = PERIODS[groupBy];
  const showYear = byDay[0]._id.slice(0, 4) !== byDay[byDay.length - 1]._id.slice(0, 4);

  const totals = new Map();
  if (next) {
    const last = start(new Date(byDay[byDay.length - 1]._id));
    for (let date = start(new Date(byDay[0]._id)); date <= last; date = next(date)) {
      totals.set(date.getTime(), { total: 0, count: 0 });
    }
  }
  byDay.forEach(day => {
    const key = start(new Date(day._id)).getTime();
    const sum = totals.get(key) || { total: 0, count: 0 };
    totals.set(key, { total: sum.total + day.total, count: sum.count + day.count });
  });

  return [...totals].map(([time, sum]) => ({ ...sum, label: label(new Date(time), showYear) }));
};

const FIGURES = ['students', 'expected', 'collected', 'owed', 'lost'];

const addUp = (rows, getKey) => {
  const groups = new Map();
  rows.forEach(row => {
    const key = getKey(row);
    const group = groups.get(key) || { ...row, ...Object.fromEntries(FIGURES.map(f => [f, 0])) };
    FIGURES.forEach(f => { group[f] += row[f]; });
    groups.set(key, group);
  });
  return [...groups.values()];
};

/**
 * One row for each intake of each course, latest first, from the outstanding report's students.
 * What students had not paid when they were terminated or discontinued is `lost`,
 * and is in neither `expected` nor `owed`.
 */
export const getIntakeRows = (students = [], intakes) => {
  const byId = new Map(intakes.map(intake => [intake._id, intake]));
  const enrolments = students.flatMap(student => student.courses.map(course => {
    const intake = byId.get(course.courseId);
    return {
      courseId: course.courseId,
      listing: intake?.listing || course.courseId,
      course: course.courseName,
      intake: intake ? getIntakeLabel(intake) : 'Unknown',
      order: intake ? intakeOrder(intake) : 0,
      students: 1,
      expected: course.price - course.unpaidOnLeaving,
      collected: course.paid,
      owed: course.balance,
      lost: course.unpaidOnLeaving
    };
  }));
  return addUp(enrolments, row => row.courseId)
    .sort((a, b) => b.order - a.order || a.course.localeCompare(b.course));
};

// Every course's students added together for each month, earliest first
export const compareIntakes = (rows) =>
  addUp(rows, row => row.intake).sort((a, b) => a.order - b.order);

// What each course has brought in, most first. Past `limit`, the rest are one "Other courses".
export const compareCourses = (rows, limit = 10) => {
  const courses = addUp(rows, row => row.listing).sort((a, b) => b.collected - a.collected);
  if (courses.length <= limit) return courses;
  const rest = courses.slice(limit - 1);
  const [other] = addUp(rest, () => 'other');
  return [...courses.slice(0, limit - 1), { ...other, listing: 'other', course: `Other courses (${rest.length})` }];
};
