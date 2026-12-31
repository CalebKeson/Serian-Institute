// controllers/adminDashboard.controller.js
// The admin's main dashboard. `today` is how things stand now, and `overview` is
// a year or all time, for every course or one course from the course list.

import Attendance from '../models/attendance.model.js';
import Course from '../models/course.model.js';
import Enrollment from '../models/enrollment.model.js';
import Event from '../models/event.model.js';
import Expense from '../models/expense.model.js';
import Grade from '../models/grade.model.js';
import IncomeTransaction from '../models/incomeTransaction.model.js';
import Payment from '../models/payment.model.js';
import Request from '../models/request.model.js';
import Student from '../models/student.model.js';
import StudentFee from '../models/studentFee.model.js';
import { getLeftReason } from '../utils/feeStatus.js';
import { TIMEZONE, getIntakeStart, hasCourseFinished } from '../utils/pastRecords.js';

const RECENT = 5;
const ONLINE = { isOnlineEnquiry: true };
const VISIT = { isOnlineEnquiry: { $ne: true } };

const getYear = (date) => Number(new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric' }).format(date));

const monthOf = (field) => ({ $dateToString: { format: '%Y-%m', date: field, timezone: TIMEZONE } });

// How many requests nobody has dealt with, and since when
const getWaiting = async (kind) => {
  const waiting = { ...kind, status: 'pending' };
  const [count, oldest] = await Promise.all([
    Request.countDocuments(waiting),
    Request.findOne(waiting).sort({ createdAt: 1 }).select('createdAt').lean()
  ]);
  return { count, since: oldest?.createdAt || null };
};

const getRecentPayments = async () => {
  const payments = await Payment.find({ status: 'completed' })
    .sort({ paymentDate: -1, createdAt: -1 })
    .limit(RECENT)
    .select('student course amount paymentDate paymentMethod receiptNumber')
    .populate({ path: 'student', select: 'user', populate: { path: 'user', select: 'name' } })
    .populate('course', 'name')
    .lean();

  return payments.map(payment => ({
    id: payment._id,
    studentId: payment.student?._id || null,
    studentName: payment.student?.user?.name || 'Unknown student',
    courseName: payment.course?.name || 'Unknown course',
    amount: payment.amount,
    date: payment.paymentDate,
    method: payment.paymentMethod,
    receiptNumber: payment.receiptNumber
  }));
};

const getRecentEnquiries = async () => {
  const enquiries = await Request.find(ONLINE)
    .sort({ submittedAt: -1 })
    .limit(RECENT)
    .select('visitorName enquiryType message description status submittedAt')
    .lean();

  return enquiries.map(enquiry => ({
    id: enquiry._id,
    name: enquiry.visitorName,
    type: enquiry.enquiryType,
    message: enquiry.message || enquiry.description,
    status: enquiry.status,
    date: enquiry.submittedAt
  }));
};

// @desc    What needs attention now, and the latest payments and enquiries
// @route   GET /api/dashboard/today
// @access  Private (Admin)
export const getToday = async (req, res, next) => {
  try {
    const now = new Date();
    const [
      students, attending, [owed], enquiries, visits, activeCourses,
      withoutPhone, expensesToApprove, recentPayments, recentEnquiries, events
    ] = await Promise.all([
      Student.countDocuments(),
      Enrollment.distinct('student', { status: 'enrolled' }),
      StudentFee.aggregate([
        { $match: { totalBalance: { $gt: 0 } } },
        { $group: { _id: null, amount: { $sum: '$totalBalance' }, students: { $sum: 1 } } }
      ]),
      getWaiting(ONLINE),
      getWaiting(VISIT),
      Course.find({ status: 'active' }).select('intakeMonth intakeYear duration').lean(),
      Student.countDocuments({ phone: { $in: [null, ''] } }),
      Expense.countDocuments({ status: 'pending' }),
      getRecentPayments(),
      getRecentEnquiries(),
      Event.find({ endDate: { $gte: now } }).sort({ startDate: 1 }).limit(3).select('title startDate location').lean()
    ]);

    res.json({
      success: true,
      data: {
        students,
        attending: attending.length,
        owed: { amount: owed?.amount || 0, students: owed?.students || 0 },
        enquiries,
        visits,
        finishedCourses: activeCourses.filter(hasCourseFinished).length,
        withoutPhone,
        expensesToApprove,
        recentPayments,
        recentEnquiries,
        events
      }
    });
  } catch (error) {
    next(error);
  }
};

const addTo = (totals, key, amount, count) => {
  const sum = totals.get(key) || { total: 0, count: 0 };
  totals.set(key, { total: sum.total + amount, count: sum.count + count });
};

const toList = (totals, name) => [...totals].map(([key, sum]) => ({ [name]: key, ...sum }));

// @desc    Money, courses and enrolments for a year or for all time
// @route   GET /api/dashboard/overview?year=<2026 or all>&listing=<course list id>
//          Without a year, the latest one with a payment, so January does not open empty
// @access  Private (Admin)
export const getOverview = async (req, res, next) => {
  try {
    const { listing } = req.query;
    const [allCourses, firstPayment, lastPayment] = await Promise.all([
      Course.find().select('name listing intakeMonth intakeYear').populate('listing', 'name').lean(),
      Payment.findOne({ status: 'completed' }).sort({ paymentDate: 1 }).select('paymentDate').lean(),
      Payment.findOne({ status: 'completed' }).sort({ paymentDate: -1 }).select('paymentDate').lean()
    ]);

    const thisYear = getYear(new Date());
    const latestYear = lastPayment ? Math.min(getYear(lastPayment.paymentDate), thisYear) : thisYear;
    const firstYear = firstPayment ? Math.min(getYear(firstPayment.paymentDate), thisYear) : thisYear;
    const chosen = req.query.year || String(latestYear);
    const year = /^\d{4}$/.test(chosen) ? chosen : null;
    const inYear = (month) => !year || month.startsWith(year);
    const getListing = (course) => ({
      id: String(course.listing?._id || course._id),
      name: course.listing?.name || course.name
    });

    const courses = new Map(allCourses
      .map(course => [String(course._id), { ...course, listing: getListing(course) }])
      .filter(([, course]) => !listing || course.listing.id === listing));
    const ofCourses = listing ? { course: { $in: allCourses.filter(c => courses.has(String(c._id))).map(c => c._id) } } : {};

    // Kenyan midnight at the start of the year
    const period = year
      ? { $gte: new Date(`${year}-01-01T00:00:00+03:00`), $lt: new Date(`${Number(year) + 1}-01-01T00:00:00+03:00`) }
      : { $exists: true };

    const [payments, enrolments, enquiries, [spent], [income], attendance, [grades]] = await Promise.all([
      Payment.aggregate([
        { $match: { status: 'completed', ...ofCourses } },
        {
          $group: {
            _id: { month: monthOf('$paymentDate'), course: '$course', method: '$paymentMethod' },
            total: { $sum: '$amount' },
            count: { $sum: 1 }
          }
        }
      ]),
      Enrollment.aggregate([
        { $match: { status: { $ne: 'waitlisted' }, ...ofCourses } },
        { $group: { _id: { course: '$course', status: '$status', leftReason: '$leftReason' }, count: { $sum: 1 } } }
      ]),
      Request.aggregate([
        { $match: { ...ONLINE, submittedAt: period } },
        { $group: { _id: monthOf('$submittedAt'), count: { $sum: 1 } } }
      ]),
      // As on the Profit & Loss page
      Expense.aggregate([
        { $match: { status: { $ne: 'cancelled' }, expenseDate: period } },
        { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
      ]),
      IncomeTransaction.aggregate([
        { $match: { status: 'received', incomeDate: period } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Attendance.aggregate([
        { $match: { date: period, ...ofCourses } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Grade.aggregate([
        { $match: { assessmentDate: period, ...ofCourses } },
        { $group: { _id: null, average: { $avg: '$percentage' }, count: { $sum: 1 } } }
      ])
    ]);

    // ---------- Money ----------
    const byMonth = new Map();
    const byCourse = new Map();
    const byMethod = new Map();
    let collected = 0;
    let paymentCount = 0;
    let previous = 0;
    payments.forEach(({ _id, total, count }) => {
      if (year && _id.month.startsWith(String(Number(year) - 1))) previous += total;
      if (!inYear(_id.month)) return;
      collected += total;
      paymentCount += count;
      addTo(byMonth, _id.month, total, count);
      addTo(byCourse, courses.get(String(_id.course))?.listing.name || 'Unknown course', total, count);
      addTo(byMethod, _id.method, total, count);
    });

    // ---------- Students, by the intake they joined ----------
    const intakes = new Map();
    const outcomes = { completed: 0, attending: 0, discontinued: 0, terminated: 0 };
    enrolments.forEach(({ _id, count }) => {
      const course = courses.get(String(_id.course));
      if (!course || (year && course.intakeYear !== year)) return;
      const outcome = getLeftReason(_id) || (_id.status === 'completed' ? 'completed' : 'attending');
      const start = getIntakeStart(course);
      const intake = intakes.get(start) || { start, completed: 0, attending: 0, discontinued: 0, terminated: 0 };
      intake[outcome] += count;
      outcomes[outcome] += count;
      intakes.set(start, intake);
    });

    // ---------- What can be chosen ----------
    const listings = new Map(allCourses.map(course => {
      const { id, name } = getListing(course);
      return [id, name];
    }));

    const registers = attendance.reduce((sum, row) => sum + row.count, 0);
    const attended = attendance
      .filter(row => ['present', 'excused'].includes(row._id))
      .reduce((sum, row) => sum + row.count, 0);

    res.json({
      success: true,
      data: {
        year: year || 'all',
        years: Array.from({ length: thisYear - firstYear + 1 }, (_, i) => String(thisYear - i)),
        collected,
        paymentCount,
        previous,
        byMonth: toList(byMonth, 'month').sort((a, b) => a.month.localeCompare(b.month)),
        byCourse: toList(byCourse, 'course').sort((a, b) => b.total - a.total),
        byMethod: toList(byMethod, 'method').sort((a, b) => b.total - a.total),
        intakes: [...intakes.values()].sort((a, b) => a.start.localeCompare(b.start)),
        outcomes,
        enquiriesByMonth: enquiries
          .map(({ _id, count }) => ({ month: _id, count }))
          .sort((a, b) => a.month.localeCompare(b.month)),
        // Left out until there is something to show. Expenses belong to no course.
        expenses: spent && !listing ? { ...spent, left: (income?.total || 0) - spent.total } : null,
        attendance: registers ? { records: registers, rate: Math.round((attended / registers) * 100) } : null,
        grades: grades ? { records: grades.count, average: Math.round(grades.average) } : null,
        courses: [...listings].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
      }
    });
  } catch (error) {
    next(error);
  }
};
