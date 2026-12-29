// controllers/courseListing.controller.js
import mongoose from 'mongoose';
import CourseListing from '../models/courseListing.model.js';
import CourseOption, { OPTION_KINDS, toKey } from '../models/courseOption.model.js';
import { errorHandler } from '../utils/error.js';

const EDITABLE = [
  'courseType', 'name', 'code', 'variantType', 'variant', 'duration', 'certification',
  'priceMode', 'terms', 'feeLines', 'minimumQualification', 'description', 'breakdown',
  'requirements', 'additionalInfo', 'workshopRequired', 'skillsLabRequired'
];

// Turn database errors into messages the person filling in the form can act on
const toFriendlyError = (error, duplicateMessage) => {
  if (error.statusCode) return error;
  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map((e) =>
      e.name === 'CastError' ? `Check the value entered for ${e.path}` : e.message);
    return errorHandler(400, [...new Set(messages)].join('. '));
  }
  if (error.code === 11000) return errorHandler(409, duplicateMessage);
  if (error.name === 'VersionError') {
    return errorHandler(409, 'Someone else changed this course while you were editing. Reload and try again.');
  }
  return errorHandler(500, error.message);
};

const DUPLICATE_COURSE = 'This course and level or option is already in the course list';

const findById = async (Model, id, label) => {
  const doc = mongoose.isValidObjectId(id) ? await Model.findById(id) : null;
  if (!doc) throw errorHandler(404, `${label} not found`);
  return doc;
};

// A hidden type or certification can stay on an entry that has it, but not be newly chosen
const checkOption = async (listing, field, kind, label) => {
  if (!listing[field] || !listing.isModified(field)) return;
  const option = await CourseOption.findOne({ _id: listing[field], kind });
  if (!option) throw errorHandler(400, `Choose a ${label} from the list`);
  if (!option.isActive) throw errorHandler(400, `"${option.name}" is hidden. Choose another ${label}.`);
};

// Admission numbers count by course code, so a code must belong to one course only
const checkCode = async (listing) => {
  if (!listing.isModified('code') && !listing.isModified('name')) return;
  const others = await CourseListing.find({ _id: { $ne: listing._id } }).select('name code');
  const code = String(listing.code || '').trim().toUpperCase();

  const sameCode = others.find((o) => o.code === code && toKey(o.name) !== toKey(listing.name));
  if (sameCode) {
    throw errorHandler(409, `Code ${code} is already used by ${sameCode.name}. Each course needs its own code.`);
  }
  const sameName = others.find((o) => toKey(o.name) === toKey(listing.name) && o.code !== code);
  if (sameName) {
    throw errorHandler(409, `${sameName.name} already uses code ${sameName.code}. Use the same code for all its levels and options.`);
  }
};

const priceSnapshot = (listing) => ({
  priceMode: listing.priceMode,
  terms: [...listing.terms],
  feeLines: listing.feeLines.map((l) => ({ name: l.name, amounts: [...l.amounts] })),
  total: listing.totalFee
});

const applyBody = (listing, body = {}) => {
  EDITABLE.forEach((field) => {
    if (body[field] !== undefined) listing[field] = body[field];
  });
};

const populated = (listing) => listing.populate([
  { path: 'courseType', select: 'name isActive' },
  { path: 'certification', select: 'name isActive' },
  { path: 'priceHistory.changedBy', select: 'name' }
]);

// ==================== COURSE LIST ====================

// GET /api/course-list?includeHidden=true
export const getListings = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const query = isAdmin && req.query.includeHidden === 'true' ? {} : { isActive: true };
    const listings = await CourseListing.find(query)
      .select('-priceHistory')
      .populate('courseType', 'name isActive')
      .populate('certification', 'name isActive')
      .sort({ name: 1, createdAt: 1 });
    res.json({ success: true, data: listings, count: listings.length });
  } catch (error) {
    next(toFriendlyError(error));
  }
};

// GET /api/course-list/:id
export const getListing = async (req, res, next) => {
  try {
    const listing = await findById(CourseListing, req.params.id, 'Course');
    await populated(listing);
    const data = listing.toJSON();
    if (req.user.role !== 'admin') delete data.priceHistory;
    res.json({ success: true, data });
  } catch (error) {
    next(toFriendlyError(error));
  }
};

// POST /api/course-list
export const createListing = async (req, res, next) => {
  try {
    const listing = new CourseListing({ createdBy: req.user._id });
    applyBody(listing, req.body);
    await listing.validate();
    await checkOption(listing, 'courseType', 'courseType', 'course type');
    await checkOption(listing, 'certification', 'certification', 'certification');
    await checkCode(listing);
    await listing.save();
    await populated(listing);
    res.status(201).json({ success: true, message: 'Course added to the list', data: listing });
  } catch (error) {
    next(toFriendlyError(error, DUPLICATE_COURSE));
  }
};

// PUT /api/course-list/:id
export const updateListing = async (req, res, next) => {
  try {
    const listing = await findById(CourseListing, req.params.id, 'Course');
    const before = priceSnapshot(listing);

    applyBody(listing, req.body);
    await listing.validate();
    await checkOption(listing, 'courseType', 'courseType', 'course type');
    await checkOption(listing, 'certification', 'certification', 'certification');
    await checkCode(listing);

    const after = priceSnapshot(listing);
    if (JSON.stringify(before) !== JSON.stringify(after)) {
      listing.priceHistory.push({ changedBy: req.user._id, from: before, to: after });
    }
    await listing.save();
    await populated(listing);
    res.json({ success: true, message: 'Course saved', data: listing });
  } catch (error) {
    next(toFriendlyError(error, DUPLICATE_COURSE));
  }
};

const readIsActive = (body) => {
  if (typeof body?.isActive !== 'boolean') throw errorHandler(400, 'isActive must be true or false');
  return body.isActive;
};

// PATCH /api/course-list/:id/visibility
export const setListingVisibility = async (req, res, next) => {
  try {
    const listing = await findById(CourseListing, req.params.id, 'Course');
    listing.isActive = readIsActive(req.body);
    await listing.save();
    res.json({ success: true, message: listing.isActive ? 'Course is showing' : 'Course hidden' });
  } catch (error) {
    next(toFriendlyError(error));
  }
};

// ==================== TYPES AND CERTIFICATIONS ====================

const usesOption = (option) => ({ [option.kind]: option._id });

// GET /api/course-list/options
export const getOptions = async (req, res, next) => {
  try {
    const query = req.user.role === 'admin' ? {} : { isActive: true };
    const [options, typeUse, certificationUse] = await Promise.all([
      CourseOption.find(query).sort({ name: 1 }).lean(),
      CourseListing.aggregate([{ $group: { _id: '$courseType', count: { $sum: 1 } } }]),
      CourseListing.aggregate([{ $group: { _id: '$certification', count: { $sum: 1 } } }])
    ]);
    const counts = new Map([...typeUse, ...certificationUse].map((u) => [String(u._id), u.count]));
    const data = options.map(({ key, ...option }) => ({
      ...option,
      usedBy: counts.get(String(option._id)) || 0
    }));
    res.json({ success: true, data });
  } catch (error) {
    next(toFriendlyError(error));
  }
};

// POST /api/course-list/options   { kind, name }
export const createOption = async (req, res, next) => {
  try {
    const { kind, name } = req.body || {};
    if (!OPTION_KINDS.includes(kind)) throw errorHandler(400, 'Unknown list');

    const existing = await CourseOption.findOne({ kind, key: toKey(name) });
    if (existing) {
      throw errorHandler(409, existing.isActive
        ? `"${existing.name}" is already in the list`
        : `"${existing.name}" is in the list but hidden. Show it again instead.`);
    }
    const option = await CourseOption.create({ kind, name, createdBy: req.user._id });
    res.status(201).json({ success: true, message: `"${option.name}" added`, data: option });
  } catch (error) {
    next(toFriendlyError(error, 'This is already in the list'));
  }
};

// PATCH /api/course-list/options/:id/visibility
export const setOptionVisibility = async (req, res, next) => {
  try {
    const option = await findById(CourseOption, req.params.id, 'Entry');
    option.isActive = readIsActive(req.body);
    await option.save();
    res.json({ success: true, message: `"${option.name}" ${option.isActive ? 'is showing' : 'hidden'}`, data: option });
  } catch (error) {
    next(toFriendlyError(error));
  }
};

// DELETE /api/course-list/options/:id
export const deleteOption = async (req, res, next) => {
  try {
    const option = await findById(CourseOption, req.params.id, 'Entry');
    if (await CourseListing.exists(usesOption(option))) {
      throw errorHandler(409, `"${option.name}" is used by a course. Hide it instead.`);
    }
    await option.deleteOne();
    res.json({ success: true, message: `"${option.name}" deleted` });
  } catch (error) {
    next(toFriendlyError(error));
  }
};
