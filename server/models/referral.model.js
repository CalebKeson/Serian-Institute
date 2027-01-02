// models/referral.model.js

import mongoose from 'mongoose';

const referralSchema = new mongoose.Schema({
  referrerName: {
    type: String,
    required: [true, 'Referrer name is required'],
    trim: true
  },
  referrerType: {
    type: String,
    enum: ['employee', 'agent', 'student', 'social_media', 'advertisement', 'walk_in', 'other'],
    required: [true, 'Referrer type is required']
  },
  referrerContact: {
    type: String,
    trim: true
  },
  referrerEmail: {
    type: String,
    trim: true,
    lowercase: true
  },
  referrerDepartment: {
    type: String,
    trim: true
  },
  referrerCode: {
    type: String,
    unique: true,
    sparse: true,
    uppercase: true,
    trim: true
  },
  studentsReferred: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student'
  }],
  totalReferrals: {
    type: Number,
    default: 0,
    min: 0
  },
  // Bonus tracking
  bonusPerStudent: {
    type: Number,
    default: 0,
    min: 0
  },
  bonusEarned: {
    type: Number,
    default: 0,
    min: 0
  },
  bonusPayments: [{
    amount: { type: Number, required: true, min: 0 },
    paidAt: { type: Date, default: Date.now },
    reference: { type: String, trim: true },
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }],
  // Whether all of it is paid. Before payments were kept one by one, this and the
  // three fields below were the only record of a payment.
  bonusPaid: {
    type: Boolean,
    default: false
  },
  bonusPaidDate: {
    type: Date
  },
  bonusPaidBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  bonusPaymentReference: {
    type: String,
    trim: true
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
referralSchema.index({ totalReferrals: -1 });
referralSchema.index({ referrerType: 1 });
referralSchema.index({ referrerCode: 1 });
referralSchema.index({ bonusPaid: 1 });

// What has been paid so far. getSummary has the same rule for the database.
referralSchema.virtual('bonusPaidTotal').get(function() {
  const payments = this.bonusPayments || [];
  if (!payments.length) return this.bonusPaid ? this.bonusEarned || 0 : 0;
  return payments.reduce((sum, payment) => sum + payment.amount, 0);
});

referralSchema.virtual('bonusOwed').get(function() {
  return Math.max(0, (this.bonusEarned || 0) - this.bonusPaidTotal);
});

referralSchema.pre('save', function(next) {
  // An old "paid" mark becomes a payment of what had been earned until now, so
  // that students sent after it can be paid for
  if (this.bonusPaid && !this.bonusPayments.length && this.bonusEarned) {
    this.bonusPayments.push({
      amount: this.bonusEarned,
      paidAt: this.bonusPaidDate || this.updatedAt,
      reference: this.bonusPaymentReference,
      paidBy: this.bonusPaidBy
    });
  }
  this.totalReferrals = this.studentsReferred.length;
  this.bonusEarned = this.totalReferrals * this.bonusPerStudent;
  this.bonusPaid = this.bonusPayments.length > 0 && !this.bonusOwed;
  next();
});

/** The totals of everyone, whether they are active or not: an inactive person can still be owed */
referralSchema.statics.getSummary = async function() {
  const paid = {
    $cond: [
      { $gt: [{ $size: { $ifNull: ['$bonusPayments', []] } }, 0] },
      { $sum: '$bonusPayments.amount' },
      { $cond: ['$bonusPaid', '$bonusEarned', 0] }
    ]
  };
  const [summary] = await this.aggregate([
    { $set: { paid } },
    {
      $group: {
        _id: null,
        referrers: { $sum: 1 },
        active: { $sum: { $cond: ['$isActive', 1, 0] } },
        students: { $sum: '$totalReferrals' },
        earned: { $sum: '$bonusEarned' },
        paid: { $sum: '$paid' },
        owed: { $sum: { $max: [0, { $subtract: ['$bonusEarned', '$paid'] }] } },
        peopleOwed: { $sum: { $cond: [{ $gt: ['$bonusEarned', '$paid'] }, 1, 0] } }
      }
    },
    { $project: { _id: 0 } }
  ]);
  return summary || { referrers: 0, active: 0, students: 0, earned: 0, paid: 0, owed: 0, peopleOwed: 0 };
};

export default mongoose.model('Referral', referralSchema);