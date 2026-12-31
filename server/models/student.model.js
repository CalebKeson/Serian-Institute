// backend/models/student.model.js - UPDATED VERSION

import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // One for each course they enrolled in. Added by the enrollment model.
  admissionNumbers: [{
    _id: false,
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    admissionNumber: { type: String, required: true }
  }],
  // Needed for new students. May not be known for past ones, so the controller checks it.
  dateOfBirth: {
    type: Date
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    required: true
  },
  // Can be missing only for past students; the controller checks
  phone: {
    type: String
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String
  },
  emergencyContact: {
    name: String,
    relationship: String,
    phone: String
  },
  enrollmentDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'graduated'],
    default: 'active'
  },
  
  // ============= NEW FIELDS =============
  
  // Student category for better classification
  studentCategory: {
    type: String,
    enum: ['current', 'graduated', 'alumni', 'transferred', 'dropped', 'prospective'],
    default: 'current'
  },
  
  // Graduation tracking
  graduationDate: {
    type: Date,
    default: null
  },
  graduationCertificate: {
    type: String,
    trim: true
  },
  graduationRemarks: {
    type: String,
    trim: true
  },
  
  // Referral tracking
  referredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Referral'
  },
  referralSource: {
    type: String,
    enum: ['employee', 'agent', 'student', 'social_media', 'advertisement', 'walk_in', 'other']
  },
  referralDetails: {
    type: String,
    trim: true
  },
  
  // Historical record tracking
  isHistoricalRecord: {
    type: Boolean,
    default: false
  },
  historicalEnrollmentDate: {
    type: Date
  },
  historicalNotes: {
    type: String,
    trim: true
  },
  
  // Academic tracking
  academicStanding: {
    type: String,
    enum: ['good', 'probation', 'warning', 'suspension', 'honors', 'distinction'],
    default: 'good'
  },
  cumulativeGPA: {
    type: Number,
    min: 0,
    max: 4,
    default: 0
  },
  totalCreditsEarned: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
studentSchema.index({ studentCategory: 1 });
studentSchema.index({ graduationDate: 1 });
studentSchema.index({ referredBy: 1 });
studentSchema.index({ isHistoricalRecord: 1 });


// Virtual to check if student has any enrollments (including completed)
studentSchema.virtual('hasEnrollments').get(async function() {
  const Enrollment = mongoose.model('Enrollment');
  const count = await Enrollment.countDocuments({
    student: this._id,
    status: { $in: ['enrolled', 'completed', 'graduated'] }
  });
  return count > 0;
});

// Virtual to get enrollment status text
studentSchema.virtual('enrollmentStatus').get(async function() {
  if (this.status === 'graduated' || this.studentCategory === 'graduated') {
    return 'graduated';
  }
  
  const Enrollment = mongoose.model('Enrollment');
  const hasActiveEnrollments = await Enrollment.countDocuments({
    student: this._id,
    status: 'enrolled'
  });
  
  if (hasActiveEnrollments > 0) {
    return 'enrolled';
  }
  
  return 'not enrolled';
});

// Virtual to get all admission numbers (including completed)
studentSchema.virtual('allAdmissionNumbers').get(async function() {
  const Enrollment = mongoose.model('Enrollment');
  const enrollments = await Enrollment.find({
    student: this._id,
    status: { $in: ['enrolled', 'completed', 'graduated'] }
  }).populate('course', 'courseCode');
  
  return enrollments.map(e => ({
    admissionNumber: e.admissionNumber,
    courseCode: e.course?.courseCode,
    status: e.status,
    completedAt: e.completedAt
  }));
});

// Method to check if student has completed all courses
studentSchema.methods.hasCompletedAllCourses = async function() {
  const Enrollment = mongoose.model('Enrollment');
  const enrollments = await Enrollment.find({
    student: this._id,
    status: { $in: ['enrolled', 'completed', 'graduated'] }
  });
  
  if (enrollments.length === 0) return false;
  
  const allCompleted = enrollments.every(e => e.status === 'completed' || e.status === 'graduated');
  return allCompleted;
};

// Method to mark student as graduated
studentSchema.methods.markAsGraduated = async function(graduationDate = new Date(), remarks = '') {
  const Enrollment = mongoose.model('Enrollment');
  
  // Mark all active enrollments as completed
  await Enrollment.updateMany(
    { student: this._id, status: 'enrolled' },
    { 
      $set: { 
        status: 'completed', 
        completedAt: graduationDate,
        completionNotes: remarks || 'Graduated from program'
      }
    }
  );
  
  // Update student record
  this.status = 'graduated';
  this.studentCategory = 'graduated';
  this.graduationDate = graduationDate;
  this.graduationRemarks = remarks;
  
  await this.save();
  return this;
};

// The student's status follows their courses: active while on one, graduated once
// they have finished and are on no other, inactive if they left without finishing.
studentSchema.statics.syncStatus = async function(studentId, session = null) {
  const [student, enrollments] = [
    await this.findById(studentId).session(session),
    await mongoose.model('Enrollment').find({ student: studentId })
      .select('status completedDate').session(session)
  ];
  if (!student || !enrollments.length) return student;

  const completed = enrollments.filter(e => e.status === 'completed');

  if (enrollments.some(e => ['enrolled', 'waitlisted'].includes(e.status))) {
    if (student.status !== 'suspended') student.status = 'active';
    student.studentCategory = 'current';
    student.graduationDate = null;
  } else if (completed.length) {
    student.status = 'graduated';
    student.studentCategory = 'graduated';
    const finished = completed.map(e => e.completedDate).filter(Boolean);
    student.graduationDate = finished.length ? new Date(Math.max(...finished)) : new Date();
  } else {
    if (student.status !== 'suspended') student.status = 'inactive';
    student.studentCategory = 'dropped';
    student.graduationDate = null;
  }

  // Only these fields, so an old record missing something else is not refused
  await student.save({ session, validateModifiedOnly: true });
  return student;
};

export default mongoose.model('Student', studentSchema);