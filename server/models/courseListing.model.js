// models/courseListing.model.js
// One entry in the course list: a course at one level, or one short course or
// driving option. Set up once. Each time it runs, an intake (Course) is created.
import mongoose from 'mongoose';
import { toKey } from './courseOption.model.js';

export const DURATIONS = [
  '1 month', 'At least 1 month', '2 months', '3 months', '6 months', '1 year', '2 years', 'Negotiable'
];
export const VARIANT_TYPES = ['none', 'level', 'short', 'option'];
export const LEVELS = ['III', 'II', 'I'];
export const PRICE_MODES = ['fixed', 'agreed'];

const wholeAmount = {
  validator: (n) => Number.isInteger(n) && n >= 0,
  message: 'Amounts must be whole numbers, 0 or more'
};

export const feeLineSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Each fee line needs a name'],
    trim: true,
    maxlength: [80, 'Fee line names cannot be more than 80 characters']
  },
  // One amount for each term, in the same order as `terms`
  amounts: [{ type: Number, required: true, validate: wholeAmount }]
}, { _id: false });

const priceSnapshot = {
  priceMode: String,
  terms: [String],
  feeLines: [feeLineSchema],
  total: Number
};

const priceChangeSchema = new mongoose.Schema({
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  changedAt: { type: Date, default: Date.now },
  from: priceSnapshot,
  to: priceSnapshot
}, { _id: false });

const text = (label, max) => ({
  type: String,
  trim: true,
  default: '',
  maxlength: [max, `${label} cannot be more than ${max} characters`]
});

const courseListingSchema = new mongoose.Schema({
  courseType: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CourseOption',
    required: [true, 'Course type is required']
  },
  name: {
    type: String,
    required: [true, 'Course name is required'],
    trim: true,
    maxlength: [100, 'Course name cannot be more than 100 characters']
  },
  code: {
    type: String,
    required: [true, 'Course code is required'],
    trim: true,
    uppercase: true,
    match: [/^[A-Z]{2,4}$/, 'Course code must be 2 to 4 letters, such as PLB or BT']
  },
  variantType: { type: String, enum: VARIANT_TYPES, default: 'none' },
  // The level ("III"), or the name of the short course or driving option
  variant: text('Level or option', 100),
  // Lower-case name + level or option, so the same entry cannot be added twice
  key: { type: String, unique: true },

  // Blank when the duration has not been decided
  duration: { type: String, enum: ['', ...DURATIONS], default: '' },
  certification: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CourseOption',
    required: [true, 'Certification is required']
  },

  // "agreed" means the price is agreed with each student when they enrol
  priceMode: { type: String, enum: PRICE_MODES, default: 'fixed' },
  terms: [{ type: String, trim: true, maxlength: [30, 'Term names cannot be more than 30 characters'] }],
  feeLines: [feeLineSchema],
  priceHistory: [priceChangeSchema],

  minimumQualification: text('Minimum qualification', 200),
  description: text('Description', 1000),
  breakdown: text('Course breakdown', 4000),
  requirements: text('Requirements', 4000),
  additionalInfo: text('Additional information', 4000),
  workshopRequired: { type: Boolean, default: false },
  skillsLabRequired: { type: Boolean, default: false },

  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, {
  timestamps: true,
  optimisticConcurrency: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

courseListingSchema.index({ code: 1 });

courseListingSchema.virtual('termTotals').get(function () {
  return (this.terms || []).map((_, i) =>
    (this.feeLines || []).reduce((sum, line) => sum + (line.amounts?.[i] || 0), 0));
});

courseListingSchema.virtual('totalFee').get(function () {
  if (this.priceMode === 'agreed') return null;
  return (this.termTotals || []).reduce((sum, amount) => sum + amount, 0);
});

courseListingSchema.virtual('displayName').get(function () {
  if (!this.variant) return this.name;
  return this.variantType === 'level'
    ? `${this.name} - Level ${this.variant}`
    : `${this.name} - ${this.variant}`;
});

courseListingSchema.pre('validate', function (next) {
  if (this.name) this.name = this.name.trim().replace(/\s+/g, ' ');

  if (this.variantType === 'none') {
    this.variant = '';
  } else if (!this.variant) {
    this.invalidate('variant', 'Enter the level, short course or option');
  } else if (this.variantType === 'level' && !LEVELS.includes(this.variant)) {
    this.invalidate('variant', 'Level must be III, II or I');
  }
  this.key = `${toKey(this.name)}|${toKey(this.variant)}`;

  if (this.priceMode === 'agreed') {
    this.terms = [];
    this.feeLines = [];
  } else {
    if (this.terms.length < 1 || this.terms.length > 6 || this.terms.some((t) => !t)) {
      this.invalidate('terms', 'Enter between 1 and 6 terms, each with a name');
    }
    if (this.feeLines.some((line) => line.amounts.length !== this.terms.length)) {
      this.invalidate('feeLines', 'Each fee line needs one amount for every term');
    }
    const names = this.feeLines.map((line) => toKey(line.name));
    if (new Set(names).size !== names.length) {
      this.invalidate('feeLines', 'Two fee lines have the same name');
    }
    if (!(this.totalFee > 0)) {
      this.invalidate('feeLines', 'The total fee must be more than 0');
    }
  }
  next();
});

export default mongoose.model('CourseListing', courseListingSchema);
