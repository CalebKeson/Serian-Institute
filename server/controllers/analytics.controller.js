// controllers/analytics.controller.js
// Visits to the website, and the enquiries that came from them.

import Analytics from '../models/analytics.model.js';
import Request from '../models/request.model.js';
import { errorHandler } from '../utils/error.js';
import { handle } from '../utils/handle.js';
import { between, getMonth, isDay, listMonths } from '../utils/money.js';
import { dayOf, TIMEZONE } from '../utils/pastRecords.js';
import { readSource } from '../utils/sources.js';

const DAY = 24 * 60 * 60 * 1000;
const MOST_DAYS = 62; // a longer period is shown by month
const DEVICES = ['desktop', 'tablet', 'mobile'];

// @route   POST /api/analytics/track
// @access  Public
export const trackPageView = handle(async (req, res) => {
  const {
    visitorId, sessionId, sourceUrl, referrer, utmSource, utmMedium, utmCampaign, utmTerm, utmContent,
    page, pageTitle, path, device, browser, os, screenWidth, screenHeight
  } = req.body;
  if (!visitorId) throw errorHandler(400, 'visitorId is required');

  const view = await Analytics.create({
    visitorId, sessionId: sessionId || visitorId, source: readSource(req.body.source).source,
    sourceUrl, referrer: referrer || req.headers.referer, utmSource, utmMedium, utmCampaign, utmTerm, utmContent,
    page, pageTitle, path: path || '/', device: DEVICES.includes(device) ? device : 'other', browser, os, screenWidth, screenHeight,
    ipAddress: req.ip
  });
  res.status(201).json({ success: true, message: 'Page view tracked successfully', data: { id: view._id } });
});

// @route   POST /api/analytics/convert
// @access  Public
export const trackConversion = handle(async (req, res) => {
  const { visitorId, requestId } = req.body;
  if (!visitorId) throw errorHandler(400, 'visitorId is required');
  const result = await Analytics.updateMany(
    { visitorId: String(visitorId) },
    { $set: { converted: true, convertedAt: new Date(), requestId: requestId || null } }
  );
  res.json({ success: true, message: 'Conversion tracked successfully', data: { updated: result.modifiedCount } });
});

/** One row for each visitor in each group, then the groups with their visitors counted */
const countVisitors = (range, group) => Analytics.aggregate([
  { $match: { visitedAt: range } },
  { $group: { _id: { group, visitor: '$visitorId' }, views: { $sum: 1 }, enquired: { $max: '$converted' } } },
  { $group: { _id: '$_id.group', visitors: { $sum: 1 }, views: { $sum: '$views' }, enquired: { $sum: { $cond: ['$enquired', 1, 0] } } } }
]);

const countEnquiries = (range, group) => Request.aggregate([
  { $match: { isOnlineEnquiry: true, createdAt: range } },
  { $group: { _id: group, enquiries: { $sum: 1 }, came: { $sum: { $cond: ['$convertedToVisit', 1, 0] } } } },
  { $sort: { enquiries: -1, _id: 1 } }
]);

const getFigures = async (range) => {
  const [[visits], [asked]] = await Promise.all([countVisitors(range, null), countEnquiries(range, null)]);
  const { visitors = 0, views = 0, enquired = 0 } = visits || {};
  const { enquiries = 0, came = 0 } = asked || {};
  return { visitors, views, enquired, enquiries, came };
};

/** Puts the rows for visits and for enquiries together, by what they are grouped by */
const join = (visits, enquiries, keys) => keys.map(key => {
  const { visitors = 0, views = 0, enquired = 0 } = visits.find(row => row._id === key) || {};
  const { enquiries: asked = 0, came = 0 } = enquiries.find(row => row._id === key) || {};
  return { key, visitors, views, enquired, enquiries: asked, came };
});

const listDays = (first, last) => {
  const days = [];
  for (let time = Date.parse(first); time <= Date.parse(last); time += DAY) days.push(new Date(time).toISOString().slice(0, 10));
  return days;
};

// @desc    Visits and enquiries in a period, with the same number of days before it to compare with
// @route   GET /api/analytics/report?startDate&endDate
// @access  Admin
export const getReport = handle(async (req, res) => {
  const endDate = isDay(req.query.endDate) ? req.query.endDate : dayOf(new Date());
  const startDate = isDay(req.query.startDate) ? req.query.startDate : dayOf(new Date(Date.parse(endDate) - 29 * DAY));
  if (startDate > endDate) throw errorHandler(400, 'The first date is after the last');

  const range = between(startDate, endDate);
  const days = Math.round((Date.parse(endDate) - Date.parse(startDate)) / DAY) + 1;
  const before = { $gte: new Date(range.$gte.getTime() - days * DAY), $lt: range.$gte };

  const isDaily = days <= MOST_DAYS;
  const periodOf = (field) => ({ $dateToString: { format: isDaily ? '%Y-%m-%d' : '%Y-%m', date: field, timezone: TIMEZONE } });

  const [figures, previous, visitsByPeriod, askedByPeriod, visitsBySource, askedBySource, askedByType] = await Promise.all([
    getFigures(range),
    getFigures(before),
    countVisitors(range, periodOf('$visitedAt')),
    countEnquiries(range, periodOf('$createdAt')),
    countVisitors(range, '$source'),
    countEnquiries(range, '$source'),
    countEnquiries(range, '$enquiryType')
  ]);

  const periods = isDaily ? listDays(startDate, endDate) : listMonths(getMonth(range.$gte), getMonth(range.$lte));
  const sources = [...new Set([...visitsBySource, ...askedBySource].map(row => row._id))];
  res.json({
    success: true,
    data: {
      days, isDaily, figures, previous,
      periods: join(visitsByPeriod, askedByPeriod, periods).map(({ key, ...row }) => ({ period: key, ...row })),
      sources: join(visitsBySource, askedBySource, sources).sort((a, b) => b.enquiries - a.enquiries || b.visitors - a.visitors),
      types: askedByType.map(row => ({ key: row._id, enquiries: row.enquiries }))
    }
  });
});
