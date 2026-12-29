// models/courseOption.model.js
// The two lists an admin can add to: course types and certifications.
import mongoose from 'mongoose';

export const OPTION_KINDS = ['courseType', 'certification'];

export const toKey = (text) => String(text ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

const courseOptionSchema = new mongoose.Schema({
  kind: {
    type: String,
    enum: OPTION_KINDS,
    required: [true, 'Kind is required']
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [60, 'Name cannot be more than 60 characters']
  },
  // Lower-case copy of the name, so "NITA" and "nita" cannot both be added
  key: { type: String },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

courseOptionSchema.index({ kind: 1, key: 1 }, { unique: true });

courseOptionSchema.pre('validate', function (next) {
  if (this.name) this.name = this.name.trim().replace(/\s+/g, ' ');
  this.key = toKey(this.name);
  next();
});

export default mongoose.model('CourseOption', courseOptionSchema);
