// models/Director.model.js
import mongoose from 'mongoose';

const repaymentSchema = new mongoose.Schema({
  amount: { type: Number, required: [true, 'Amount is required'], min: [1, 'Enter a valid amount'] },
  // Part of a loan paid back, or a share of the profit
  type: { type: String, enum: ['repayment', 'dividend'], default: 'repayment' },
  paymentDate: { type: Date, required: [true, 'Payment date is required'] },
  paymentMethod: { type: String, enum: ['mpesa', 'bank_transfer', 'cash', 'cheque', 'other'], default: 'bank_transfer' },
  reference: { type: String, trim: true },
  description: { type: String, trim: true },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});

const directorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Director name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required']
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String
  },
  role: {
    type: String,
    enum: ['chairman', 'secretary', 'treasurer', 'member'],
    default: 'member'
  },
  shareholding: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  // What the college paid them. What they put in is among the income transactions.
  repayments: [repaymentSchema],
  // Paid back before each repayment had a record of its own
  totalRepaid: {
    type: Number,
    default: 0
  },
  notes: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

export default mongoose.model('Director', directorSchema);