// controllers/request.controller.js
// What people ask for, at the college (visits) and on the website (enquiries).

import Request from '../models/request.model.js';
import User from '../models/user.model.js';
import Analytics from '../models/analytics.model.js';
import NotificationService from '../services/notificationService.js';
import { errorHandler } from '../utils/error.js';
import { handle } from '../utils/handle.js';
import { contains, dated, getPage } from '../utils/money.js';
import { dayOf } from '../utils/pastRecords.js';
import { readSource } from '../utils/sources.js';

const FIELDS = ['visitorName', 'visitorEmail', 'visitorPhone', 'purpose', 'department', 'description', 'priority'];
const TYPES = { online: { isOnlineEnquiry: true }, physical: { isOnlineEnquiry: { $ne: true } } };
const STAFF = ['admin', 'instructor', 'receptionist'];

const withPeople = (query) => query
  .populate('receptionist', 'name email')
  .populate('assignedTo', 'name email role')
  .populate('notes.addedBy', 'name role')
  .populate('courseOfInterest', 'courseCode name');

/** An admin sees everything. Others see what they recorded and what was given to them. */
const visibleTo = (user) => {
  if (user.role === 'admin') return {};
  if (STAFF.includes(user.role)) return { $or: [{ receptionist: user._id }, { assignedTo: user._id }] };
  throw errorHandler(403, 'Only staff can see requests');
};

const isSame = (person, user) => Boolean(person) && String(person._id || person) === String(user._id);

/** The request, and how the person asking is connected to it */
const findFor = async (id, user) => {
  const request = await Request.findById(id);
  if (!request) throw errorHandler(404, 'Request not found');
  const access = {
    isAdmin: user.role === 'admin',
    isCreator: isSame(request.receptionist, user),
    isAssigned: isSame(request.assignedTo, user)
  };
  if (!Object.values(access).some(Boolean)) throw errorHandler(403, 'This request was not given to you');
  return { request, access };
};

const pick = (body) => Object.fromEntries(FIELDS.filter(field => body[field] !== undefined).map(field => [field, body[field]]));

/** Tells the people on a request about a change, except the one who made it */
const tell = async (request, user, { title, message }, { withAdmins = false } = {}) => {
  const admins = withAdmins ? await User.find({ role: 'admin', isActive: true }).distinct('_id') : [];
  const people = [request.receptionist?._id, request.assignedTo?._id, ...admins].filter(Boolean).map(String);
  const others = [...new Set(people)].filter(id => id !== String(user._id));
  if (!others.length) return;
  await NotificationService.createForMultiple(others, { title, message, type: 'request', actionUrl: `/requests/${request._id}` });
};

const kindOf = (request) => (request.isOnlineEnquiry ? 'enquiry' : 'request');
const shorten = (text, length = 50) => (text.length > length ? `${text.slice(0, length - 1)}…` : text);

// @route   POST /api/requests
export const createRequest = handle(async (req, res) => {
  const request = await Request.create({ ...pick(req.body), receptionist: req.user._id });

  if (req.user.role !== 'admin') {
    await NotificationService.createForRole('admin', {
      title: 'New Visitor Request',
      message: `${request.visitorName} came about: ${request.purpose}`,
      type: 'request',
      actionUrl: `/requests/${request._id}`
    });
  }
  res.status(201).json({ success: true, message: 'Request saved', data: request });
});

// @route   GET /api/requests
export const getAllRequests = handle(async (req, res) => {
  const { type, status, source, priority, search, startDate, endDate, page, limit } = req.query;
  const match = {
    $and: [
      visibleTo(req.user),
      TYPES[type] || {},
      dated('createdAt', startDate, endDate),
      {
        ...(status && { status: String(status) }),
        ...(source && { source: String(source) }),
        ...(priority && { priority: String(priority) })
      },
      search ? { $or: ['visitorName', 'visitorEmail', 'visitorPhone', 'description'].map(field => ({ [field]: contains(search) })) } : {}
    ]
  };
  const { rows, pagination } = await getPage(
    Request, match, { page, limit, sort: { createdAt: -1, _id: -1 } },
    query => query.select('-notes -attachments -ipAddress -userAgent').populate('assignedTo', 'name role').lean()
  );
  res.json({ success: true, data: rows, pagination });
});

// @route   GET /api/requests/stats
export const getRequestStats = handle(async (req, res) => {
  const match = { $and: [visibleTo(req.user), TYPES[req.query.type] || {}] };
  const today = dayOf(new Date());
  const count = (condition) => ({ $sum: { $cond: [condition, 1, 0] } });

  const [[totals], sources] = await Promise.all([
    Request.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          today: count({ $gte: ['$createdAt', dated('day', today).day.$gte] }),
          pending: count({ $eq: ['$status', 'pending'] }),
          inProgress: count({ $eq: ['$status', 'in-progress'] }),
          completed: count({ $eq: ['$status', 'completed'] }),
          online: count('$isOnlineEnquiry'),
          visited: count('$convertedToVisit')
        }
      },
      { $project: { _id: 0 } }
    ]),
    Request.aggregate([
      { $match: { $and: [match, TYPES.online] } },
      { $group: { _id: '$source', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 1 }
    ])
  ]);

  const none = { total: 0, today: 0, pending: 0, inProgress: 0, completed: 0, online: 0, visited: 0 };
  res.json({
    success: true,
    data: { ...none, ...totals, topSource: sources[0] ? { source: sources[0]._id, count: sources[0].count } : null }
  });
});

// @desc    How many came in today, for the number beside the menu link
// @route   GET /api/requests/today-count
export const getTodayRequestCount = handle(async (req, res) => {
  const count = ['admin', 'receptionist'].includes(req.user.role)
    ? await Request.countDocuments({ $and: [visibleTo(req.user), dated('createdAt', dayOf(new Date()))] })
    : 0;
  res.json({ success: true, data: { count } });
});

// @desc    The people a request can be given to
// @route   GET /api/requests/staff
export const getStaffMembers = handle(async (req, res) => {
  const staff = await User.find({ role: { $in: STAFF }, isActive: true }).select('name role').sort('name');
  res.json({ success: true, data: staff });
});

// @route   GET /api/requests/:id
export const getRequest = handle(async (req, res) => {
  const { request } = await findFor(req.params.id, req.user);
  res.json({ success: true, data: await withPeople(Request.findById(request._id)) });
});

// @desc    Correct the details, or move the request along
// @route   PUT /api/requests/:id
export const updateRequest = handle(async (req, res) => {
  const { request, access } = await findFor(req.params.id, req.user);
  const { status } = req.body;
  const before = request.status;
  const changes = pick(req.body);

  if (Object.keys(changes).length) {
    if (!access.isAdmin && !access.isCreator) throw errorHandler(403, 'Only the person who recorded this can correct it');
    request.set(changes);
  }
  if (status && status !== before) {
    if (!access.isAdmin && !access.isAssigned) throw errorHandler(403, 'Only an admin or the person handling this can change its status');
    request.status = status;
    request.resolvedDate = status === 'completed' ? new Date() : undefined;
  }
  await request.save();

  const saved = await withPeople(Request.findById(request._id));
  if (saved.status !== before) {
    const label = { pending: 'waiting', 'in-progress': 'in progress', completed: 'done', cancelled: 'cancelled' }[saved.status];
    await tell(saved, req.user, {
      title: saved.status === 'completed' ? 'Request Completed' : 'Request Updated',
      message: `The ${kindOf(saved)} from ${saved.visitorName} is now ${label}`
    }, { withAdmins: saved.status === 'completed' });
  }
  res.json({ success: true, message: 'Request updated', data: saved });
});

// @route   DELETE /api/requests/:id
export const deleteRequest = handle(async (req, res) => {
  const request = await Request.findByIdAndDelete(req.params.id);
  if (!request) throw errorHandler(404, 'Request not found');
  res.json({ success: true, message: 'Request deleted' });
});

// @route   POST /api/requests/:id/notes
export const addNote = handle(async (req, res) => {
  const content = String(req.body.content || '').trim();
  if (!content) throw errorHandler(400, 'Write the note first');

  const { request } = await findFor(req.params.id, req.user);
  request.notes.push({ content, addedBy: req.user._id });
  await request.save();

  const saved = await withPeople(Request.findById(request._id));
  await tell(saved, req.user, {
    title: 'New Note on Request',
    message: `${req.user.name} wrote about ${saved.visitorName}: "${shorten(content)}"`
  }, { withAdmins: true });
  res.status(201).json({ success: true, message: 'Note added', data: saved });
});

// @desc    Give a request to a member of staff
// @route   POST /api/requests/:id/assign
export const assignRequest = handle(async (req, res) => {
  const { request } = await findFor(req.params.id, req.user);
  const person = await User.findOne({ _id: req.body.assignedTo, role: { $in: STAFF }, isActive: true });
  if (!person) throw errorHandler(400, 'Choose a member of staff');

  const isNew = !isSame(request.assignedTo, person);
  if (isNew) {
    request.assignedTo = person._id;
    if (request.status === 'pending') request.status = 'in-progress';
    request.notes.push({ content: `Given to ${person.name}`, addedBy: req.user._id });
    await request.save();
  }

  const saved = await withPeople(Request.findById(request._id));
  if (isNew && !isSame(person, req.user)) {
    await NotificationService.createNotification({
      recipientId: person._id,
      title: 'Request Given to You',
      message: `${req.user.name} asked you to handle the ${kindOf(saved)} from ${saved.visitorName}`,
      type: 'request',
      actionUrl: `/requests/${saved._id}`
    });
  }
  res.json({ success: true, message: `Given to ${person.name}`, data: saved });
});

// @desc    Someone who enquired online has come to the college
// @route   POST /api/requests/:id/convert-to-visit
export const convertEnquiryToVisit = handle(async (req, res) => {
  const { request } = await findFor(req.params.id, req.user);
  if (!request.isOnlineEnquiry) throw errorHandler(400, 'This is not an online enquiry');
  if (request.convertedToVisit) throw errorHandler(400, 'This person is already marked as having visited');

  request.convertedToVisit = true;
  request.convertedAt = new Date();
  if (request.status === 'pending') request.status = 'in-progress';
  await request.save();
  res.json({ success: true, message: 'Marked as visited', data: await withPeople(Request.findById(request._id)) });
});

// ============ FROM THE WEBSITE, WITHOUT SIGNING IN ============

const ENQUIRY_TYPES = {
  course_inquiry: ['Admission Inquiry', 'Admissions'],
  admission_inquiry: ['Admission Inquiry', 'Admissions'],
  fee_inquiry: ['Fee Payment', 'Accounts'],
  general_inquiry: ['Other', 'Administration'],
  complaint: ['Complaint', 'Administration'],
  feedback: ['Other', 'Administration'],
  other: ['Other', 'Administration']
};

const SOURCE_NAMES = {
  google: 'Google', facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', tiktok: 'TikTok',
  twitter: 'X (Twitter)', referral: 'another website', direct: 'the website', advertisement: 'an advert'
};

// @route   POST /api/requests/enquiry
// @access  Public
export const submitEnquiry = handle(async (req, res) => {
  const { enquiryType, courseOfInterest, courseOfInterestNames, preferredContactMethod, bestTimeToContact, visitorId } = req.body;
  const [name, email, phone, message] = ['visitorName', 'visitorEmail', 'visitorPhone', 'message'].map(field => String(req.body[field] || '').trim());

  if (!name) throw errorHandler(400, 'Full name is required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw errorHandler(400, 'Valid email address is required');
  if (!phone) throw errorHandler(400, 'Phone number is required');
  if (!message) throw errorHandler(400, 'Message is required');

  // Every request belongs to a member of staff. Those from the website go to an admin.
  const admins = await User.find({ role: 'admin', isActive: true }).distinct('_id');
  if (!admins.length) throw errorHandler(503, 'Enquiries cannot be received right now. Please call us instead.');

  const [purpose, department] = ENQUIRY_TYPES[enquiryType] || ENQUIRY_TYPES.general_inquiry;
  const found = readSource(req.body.source);
  const enquiry = await Request.create({
    visitorName: name,
    visitorEmail: email,
    visitorPhone: phone,
    message,
    description: message.slice(0, 500),
    purpose: req.body.purpose || purpose,
    department,
    enquiryType: enquiryType || 'general_inquiry',
    courseOfInterest: courseOfInterest || [],
    courseOfInterestNames: courseOfInterestNames || [],
    preferredContactMethod: preferredContactMethod || 'email',
    bestTimeToContact: bestTimeToContact || 'anytime',
    isOnlineEnquiry: true,
    receptionist: admins[0],
    submittedAt: new Date(),
    ...found,
    ...(found.source === 'other' && !found.sourceOther && { sourceOther: req.body.sourceOther }),
    sourceUrl: req.body.sourceUrl,
    referrer: req.body.referrer || req.headers.referer,
    utmSource: req.body.utmSource,
    utmMedium: req.body.utmMedium,
    utmCampaign: req.body.utmCampaign,
    utmTerm: req.body.utmTerm,
    utmContent: req.body.utmContent,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });

  if (visitorId) {
    await Analytics.updateMany(
      { visitorId: String(visitorId) },
      { $set: { converted: true, convertedAt: new Date(), requestId: enquiry._id } }
    );
  }
  await NotificationService.createForMultiple(admins, {
    title: 'New Online Enquiry',
    message: `${shorten(name)} sent an enquiry from ${SOURCE_NAMES[enquiry.source] || enquiry.sourceOther || 'another source'}: "${shorten(message, 120)}"`,
    type: 'request',
    actionUrl: `/requests/${enquiry._id}`
  });

  res.status(201).json({
    success: true,
    message: 'Enquiry submitted successfully! We will contact you shortly.',
    data: {
      id: enquiry._id,
      visitorName: enquiry.visitorName,
      visitorEmail: enquiry.visitorEmail,
      visitorPhone: enquiry.visitorPhone,
      enquiryType: enquiry.enquiryTypeDisplay,
      purpose: enquiry.purpose,
      department: enquiry.department,
      submittedAt: enquiry.submittedAt,
      source: enquiry.sourceDisplay
    }
  });
});
