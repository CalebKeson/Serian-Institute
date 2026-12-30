// models/StudentFee.model.js
import mongoose from 'mongoose';
import { getCourseFee, getLeftReason } from '../utils/feeStatus.js';

const studentFeeSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Student is required'],
    unique: true,
    index: true
  },
  courses: [{
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true
    },
    coursePrice: {
      type: Number,
      required: true,
      min: [0, 'Price cannot be negative']
    },
    // Kept only while the admin has agreed a different fee with this student.
    // coursePrice is then the agreed fee, and this is the normal one.
    normalPrice: {
      type: Number,
      min: 0
    },
    feeReason: {
      type: String,
      trim: true,
      maxlength: 200
    },
    feeSetBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    feeSetAt: {
      type: Date
    },
    totalPaid: {
      type: Number,
      default: 0,
      min: [0, 'Total paid cannot be negative']
    },
    remainingBalance: {
      type: Number,
      default: 0,
      min: [0, 'Remaining balance cannot be negative']
    },
    paymentPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    status: {
      type: String,
      enum: ['unpaid', 'partial', 'paid', 'overpaid', 'terminated', 'discontinued'],
      default: 'unpaid'
    },
    // Set when the student has left the course
    leftReason: {
      type: String,
      enum: ['terminated', 'discontinued']
    },
    // What was still unpaid when they left. Not counted as money owed.
    unpaidOnLeaving: {
      type: Number,
      default: 0,
      min: 0
    },
    lastPaymentDate: {
      type: Date
    },
    payments: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment'
    }]
  }],
  totalFees: {
    type: Number,
    default: 0,
    min: [0, 'Total fees cannot be negative']
  },
  totalPaid: {
    type: Number,
    default: 0,
    min: [0, 'Total paid cannot be negative']
  },
  totalBalance: {
    type: Number,
    default: 0,
    min: [0, 'Total balance cannot be negative']
  },
  overallPercentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
studentFeeSchema.index({ 'courses.status': 1 });
studentFeeSchema.index({ totalBalance: -1 });
studentFeeSchema.index({ overallPercentage: -1 });

// Pre-save middleware to calculate totals and percentages
studentFeeSchema.pre('save', function(next) {
  // Calculate totals for each course
  this.courses.forEach(course => {
    const fee = getCourseFee({
      price: course.coursePrice,
      paid: course.totalPaid,
      left: course.leftReason
    });
    course.remainingBalance = fee.balance;
    course.unpaidOnLeaving = fee.unpaidOnLeaving;
    course.paymentPercentage = fee.percentage;
    course.status = fee.status;
  });

  // Calculate overall totals
  this.totalFees = this.courses.reduce(
    // Someone who left is only expected to have paid what they paid
    (sum, course) => sum + course.coursePrice - course.unpaidOnLeaving, 0
  );
  this.totalPaid = this.courses.reduce((sum, course) => sum + course.totalPaid, 0);
  // Added up per course, so paying extra on one does not hide a balance on another
  this.totalBalance = this.courses.reduce((sum, course) => sum + course.remainingBalance, 0);
  this.overallPercentage = this.totalFees > 0 
    ? Math.min(100, Math.round((this.totalPaid / this.totalFees) * 100)) 
    : 0;
  
  this.lastUpdated = new Date();
  next();
});

// FIXED: Static method to find or create a student fee record
studentFeeSchema.statics.findOrCreate = async function(studentId, session) {
  try {
    // Try to find existing fee record
    let studentFee = await this.findOne({ student: studentId })
      .populate({
        path: 'courses.course',
        select: 'courseCode name price'
      })
      .populate({
        path: 'courses.payments',
        select: 'amount paymentDate paymentMethod transactionId paymentFor status'
      })
      .session(session);
    
    // If not found, create new one
    if (!studentFee) {
      const [newStudentFee] = await this.create([{
        student: studentId,
        courses: []
      }], { session });
      
      studentFee = await this.findById(newStudentFee._id)
        .populate({
          path: 'courses.course',
          select: 'courseCode name price'
        })
        .session(session);
    }
    
    return studentFee;
  } catch (error) {
    console.error('Error in findOrCreate:', error);
    throw error;
  }
};

// Bring one course on the student's fee record in line with their payments and
// enrolment. Call after either of them changes, inside the same session.
studentFeeSchema.statics.syncCourse = async function(studentId, courseId, session) {
  const payments = await mongoose.model('Payment')
    .find({ student: studentId, course: courseId, status: 'completed' })
    .sort({ paymentDate: 1 })
    .session(session);
  const enrollment = await mongoose.model('Enrollment')
    .findOne({ student: studentId, course: courseId })
    .session(session);

  const studentFee =
    (await this.findOne({ student: studentId }).session(session)) ||
    new this({ student: studentId, courses: [] });
  let entry = studentFee.courses.find(c => c.course?.toString() === courseId.toString());

  if (!entry) {
    const course = await mongoose.model('Course').findById(courseId).session(session);
    if (!course) throw new Error('Course not found');
    studentFee.courses.push({ course: courseId, coursePrice: course.price || 0 });
    entry = studentFee.courses[studentFee.courses.length - 1];
  }

  entry.payments = payments.map(p => p._id);
  entry.totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  entry.lastPaymentDate = payments[payments.length - 1]?.paymentDate;
  entry.leftReason = getLeftReason(enrollment) || undefined;

  await studentFee.save({ session });
  return studentFee;
};

// Give one student a different fee for a course, or put the normal fee back
// with agreed = null. Returns the course entry, or null if there is none.
studentFeeSchema.statics.setCourseFee = async function(studentId, courseId, agreed, userId, session) {
  const studentFee = await this.findOne({ student: studentId }).session(session);
  const entry = studentFee?.courses.find(c => c.course?.toString() === courseId.toString());
  if (!entry) return null;

  const normalPrice = entry.normalPrice ?? entry.coursePrice;
  const isDifferent = agreed && agreed.fee !== normalPrice;

  entry.coursePrice = isDifferent ? agreed.fee : normalPrice;
  entry.normalPrice = isDifferent ? normalPrice : undefined;
  entry.feeReason = isDifferent ? agreed.reason : undefined;
  entry.feeSetBy = isDifferent ? userId : undefined;
  entry.feeSetAt = isDifferent ? new Date() : undefined;

  await studentFee.save({ session });
  return entry;
};

// Static method to get all students with fee summaries
studentFeeSchema.statics.getAllFeeSummaries = async function(filters = {}) {
  const matchStage = {};
  
  if (filters.status) {
    matchStage['courses.status'] = filters.status;
  }
  if (filters.minBalance) {
    matchStage.totalBalance = { $gte: filters.minBalance };
  }
  if (filters.maxBalance) {
    matchStage.totalBalance = { ...matchStage.totalBalance, $lte: filters.maxBalance };
  }

  return this.aggregate([
    { $match: matchStage },
    {
      $lookup: {
        from: 'students',
        localField: 'student',
        foreignField: '_id',
        as: 'studentInfo'
      }
    },
    { $unwind: '$studentInfo' },
    {
      $lookup: {
        from: 'users',
        localField: 'studentInfo.user',
        foreignField: '_id',
        as: 'userInfo'
      }
    },
    { $unwind: '$userInfo' },
    {
      $project: {
        studentId: '$studentInfo._id',
        admissionNumbers: '$studentInfo.admissionNumbers',
        studentName: '$userInfo.name',
        studentEmail: '$userInfo.email',
        totalFees: 1,
        totalPaid: 1,
        totalBalance: 1,
        overallPercentage: 1,
        courseCount: { $size: '$courses' },
        paymentStatus: {
          $switch: {
            branches: [
              {
                case: {
                  $and: [
                    { $gt: [{ $size: '$courses' }, 0] },
                    { $setIsSubset: ['$courses.status', ['terminated', 'discontinued']] }
                  ]
                },
                then: {
                  $cond: [{ $in: ['terminated', '$courses.status'] }, 'Terminated', 'Discontinued']
                }
              },
              { case: { $eq: ['$totalBalance', 0] }, then: 'Cleared' },
              { case: { $eq: ['$totalPaid', 0] }, then: 'Not paid' },
              { case: { $gt: ['$totalPaid', 0] }, then: 'Balance' }
            ],
            default: 'Unknown'
          }
        },
        lastUpdated: 1
      }
    },
    { $sort: { totalBalance: -1 } }
  ]);
};

// Virtual for payment summary
studentFeeSchema.virtual('paymentSummary').get(function() {
  return {
    totalFees: this.totalFees,
    totalPaid: this.totalPaid,
    totalBalance: this.totalBalance,
    overallPercentage: this.overallPercentage,
    paymentStatus: this.totalBalance === 0 ? 'Cleared' : 
                   this.totalPaid === 0 ? 'Not paid' : 'Balance'
  };
});

// Virtual for course breakdown
studentFeeSchema.virtual('courseBreakdown').get(function() {
  return this.courses.map(course => ({
    courseId: course.course?._id,
    courseCode: course.course?.courseCode,
    courseName: course.course?.name,
    price: course.coursePrice,
    normalPrice: course.normalPrice,
    paid: course.totalPaid,
    balance: course.remainingBalance,
    unpaidOnLeaving: course.unpaidOnLeaving,
    percentage: course.paymentPercentage,
    status: course.status,
    lastPayment: course.lastPaymentDate,
    paymentsCount: course.payments?.length || 0
  }));
});

// Virtual for alert status
studentFeeSchema.virtual('alertStatus').get(function() {
  if (this.overallPercentage >= 100) return 'success';
  if (this.overallPercentage >= 50) return 'warning';
  if (this.totalPaid > 0) return 'danger';
  return 'muted';
});

const StudentFee = mongoose.model('StudentFee', studentFeeSchema);

export default StudentFee;