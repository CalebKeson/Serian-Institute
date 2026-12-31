// backend/controllers/payment.controller.js - COMPLETE UPDATED VERSION

import Payment from '../models/payment.model.js';
import StudentFee from '../models/studentFee.model.js';
import Course from '../models/course.model.js';
import Student from '../models/student.model.js'; 
import Enrollment from '../models/enrollment.model.js';
import { errorHandler } from '../utils/error.js';
import { getAdmissionNumber } from '../utils/admissionNumbers.js';
import mongoose from 'mongoose';
import NotificationService from '../services/notificationService.js';
import { isPastRecord } from '../utils/pastRecords.js';
import { matchCourses } from '../utils/courseFilter.js';
import { getStudentAdmissionNumbers } from '../services/admissionNumberService.js';
import { createIncomeFromPayment, syncIncomeWithPayment } from '../services/incomeService.js';

const cleanCode = (value) => value?.toString().toUpperCase().trim() || undefined;
const dayOf = (date) => new Date(date).toISOString().split('T')[0];

// @desc    Record a payment. It can be split between several students or
//          courses: send `splits: [{ studentId, courseId, amount }]`. If its code
//          is already recorded, send `shareOfExisting: true` to add this as
//          another share of that same payment.
// @route   POST /api/payments
// @access  Private (Admin, Instructor)
export const recordPayment = async (req, res, next) => {
  const {
    studentId,
    courseId,
    amount,
    splits,
    shareOfExisting,
    paymentMethod,
    paymentReference,
    paymentFor,
    notes,
    payerName,
    payerRelationship,
    payerContact,
    payerNotes
  } = req.body;

  const shares = (Array.isArray(splits) && splits.length ? splits : [{ studentId, courseId, amount }])
    .map(s => ({ ...s, amount: Number(s.amount) }));
  const receiptNumber = cleanCode(req.body.receiptNumber);
  const transactionId = cleanCode(req.body.transactionId);
  const paymentDate = req.body.paymentDate ? new Date(req.body.paymentDate) : new Date();

  if (shares.some(s => !s.studentId || !s.courseId) || !paymentMethod) {
    return next(errorHandler(400, 'Student, course, amount, and payment method are required'));
  }
  if (shares.some(s => !Number.isFinite(s.amount) || s.amount <= 0)) {
    return next(errorHandler(400, 'Every amount must be more than zero'));
  }
  if (new Set(shares.map(s => `${s.studentId}/${s.courseId}`)).size !== shares.length) {
    return next(errorHandler(400, 'The same student and course is listed twice. Put it on one line'));
  }
  if (!payerName?.trim()) return next(errorHandler(400, 'Payer name is required'));
  if (!receiptNumber) return next(errorHandler(400, 'Receipt number is required'));
  if (Number.isNaN(paymentDate.getTime())) return next(errorHandler(400, 'Payment date is not valid'));

  const session = await mongoose.startSession();
  const saved = [];

  try {
    session.startTransaction();

    // Has this code or receipt been recorded before?
    const existing = await Payment.find({
      $or: [{ receiptNumber }, ...(transactionId ? [{ transactionId }] : [])]
    })
      .populate({ path: 'student', populate: { path: 'user', select: 'name' } })
      .populate('course', 'name')
      .session(session);

    if (existing.length) {
      const describe = (p) =>
        `${p.student?.user?.name || 'a student'}, ${p.course?.name || 'no course'} (KSh ${p.amount.toLocaleString()} on ${new Date(p.paymentDate).toLocaleDateString('en-GB')})`;

      // It is the same payment only if the code (or the receipt, where there is
      // no code), the method and the day all agree
      const different = existing.find(p =>
        (transactionId || p.transactionId
          ? p.transactionId !== transactionId
          : p.receiptNumber !== receiptNumber) ||
        p.paymentMethod !== paymentMethod ||
        dayOf(p.paymentDate) !== dayOf(paymentDate)
      );
      const repeated = existing.find(p =>
        shares.some(s =>
          p.student?._id.toString() === s.studentId.toString() &&
          p.course?._id.toString() === s.courseId.toString()
        )
      );

      const usedCode = existing.some(p => transactionId && p.transactionId === transactionId);
      const what = usedCode ? `Code ${transactionId}` : `Receipt ${receiptNumber}`;
      const list = existing.map(describe).join('; ');

      if (different || repeated || !shareOfExisting) {
        await session.abortTransaction();
        let message = `${what} is already recorded for ${list}.`;
        if (repeated) message = `This payment is already recorded for ${describe(repeated)}.`;
        else if (different) message += ' The code, method or date is different, so it is not the same payment.';

        return res.status(409).json({
          success: false,
          message,
          data: { canShare: !different && !repeated }
        });
      }
    }

    const isSplit = shares.length > 1 || existing.length > 0;
    const splitGroup = isSplit
      ? existing.find(p => p.splitGroup)?.splitGroup || new mongoose.Types.ObjectId()
      : undefined;
    let splitPart = Math.max(0, ...existing.map(p => p.splitPart || 1));

    if (existing.length) {
      await Payment.updateMany(
        { _id: { $in: existing.map(p => p._id) } },
        { $set: { splitGroup } },
        { session }
      );
    }

    for (const share of shares) {
      const student = await Student.findById(share.studentId)
        .populate('user', 'name email')
        .session(session);
      if (!student) throw errorHandler(404, 'Student not found');

      const course = await Course.findById(share.courseId)
        .populate('instructor', 'name email')
        .session(session);
      if (!course) throw errorHandler(404, 'Course not found');

      // Those who finished or left can still pay what remained
      const enrollment = await Enrollment.findOne({
        student: share.studentId,
        course: share.courseId,
        status: { $in: ['enrolled', 'completed', 'dropped'] }
      }).session(session);
      if (!enrollment) {
        throw errorHandler(400, `${student.user?.name || 'Student'} is not enrolled in ${course.name}`);
      }

      // Nothing more is recorded for a graduate once the course is paid for
      if (student.status === 'graduated') {
        const fees = await StudentFee.findOne({ student: share.studentId }).session(session);
        const entry = fees?.courses.find(c => c.course.toString() === share.courseId.toString());
        if (entry && entry.remainingBalance <= 0) {
          throw errorHandler(400, `${student.user?.name || 'This student'} has graduated and owes nothing for ${course.name}, so no more payments can be recorded`);
        }
      }

      splitPart += 1;
      const [payment] = await Payment.create([{
        student: share.studentId,
        enrollment: enrollment._id,
        course: share.courseId,
        amount: share.amount,
        paymentMethod,
        transactionId,
        splitGroup,
        splitPart,
        paymentReference: paymentReference || undefined,
        receiptNumber,
        paymentFor: paymentFor || 'tuition',
        paymentDate,
        notes: notes || undefined,
        recordedBy: req.user._id,
        status: 'completed',
        payerName: payerName.trim(),
        payerRelationship: payerRelationship || 'self',
        payerContact: payerContact || undefined,
        payerNotes: payerNotes || undefined
      }], { session });

      await createIncomeFromPayment(payment, course, student, req.user._id, session);
      await StudentFee.syncCourse(share.studentId, share.courseId, session);

      saved.push({ payment, student, course });
    }

    await session.commitTransaction();
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    if (error.statusCode) return next(error);

    console.error('Payment recording error:', error);
    if (error.code === 11000 && /receiptNumber|transactionId/.test(error.message)) {
      return next(errorHandler(400, 'This receipt number or code has already been recorded'));
    }
    return next(errorHandler(500, 'The payment was not saved. Please try again'));
  } finally {
    session.endSession();
  }

  // Entering an old payment tells nobody
  if (!isPastRecord(paymentDate)) try {
    for (const { payment, student, course } of saved) {
      const studentName = student.user?.name || 'Student';
      const formattedAmount = `KSh ${payment.amount.toLocaleString()}`;

      await NotificationService.createForRole('admin', {
        title: '💰 New Payment Received',
        message: `Payment of ${formattedAmount} received from ${studentName} for ${course.name}. Payer: ${payment.payerName} (${payment.payerRelationshipDisplay}). Receipt: ${receiptNumber}`,
        type: 'payment',
        actionUrl: `/fees/student/${student._id}`
      });

      if (student.user) {
        await NotificationService.createNotification({
          recipientId: student.user._id,
          title: '✅ Payment Confirmed',
          message: `Your payment of ${formattedAmount} via ${payment.paymentMethodDisplay} has been received for ${course.name}. Receipt Number: ${receiptNumber}. Thank you for your payment!`,
          type: 'payment',
          actionUrl: '/my-fees'
        });
      }

      if (course.instructor) {
        await NotificationService.createNotification({
          recipientId: course.instructor._id,
          title: '💰 Student Payment',
          message: `${studentName} has made a payment of ${formattedAmount} for ${course.name}. Receipt: ${receiptNumber}`,
          type: 'payment',
          actionUrl: `/courses/${course._id}/enrollments`
        });
      }
    }
  } catch (notificationError) {
    console.error('Failed to send payment notifications:', notificationError);
  }

  try {
    const payments = await Payment.find({ _id: { $in: saved.map(s => s.payment._id) } })
      .sort({ splitPart: 1 })
      .populate({
        path: 'student',
        select: 'admissionNumbers',
        populate: { path: 'user', select: 'name email' }
      })
      .populate('course', 'courseCode name price')
      .populate('recordedBy', 'name email');
    const firstStudent = shares[0].studentId;

    res.status(201).json({
      success: true,
      data: {
        payment: payments[0],
        payments,
        outstandingBalances: await Payment.getStudentOutstandingBalances(firstStudent),
        paymentSummary: await Payment.getStudentPaymentSummary(firstStudent)
      },
      message: payments.length > 1
        ? `Payment recorded and split ${payments.length} ways`
        : 'Payment recorded successfully'
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get all payments with filters
// @route   GET /api/payments
// @access  Private (Admin, Receptionist, Instructor)
export const getPayments = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      studentId,
      courseId,
      paymentMethod,
      paymentFor,
      startDate,
      endDate,
      status = 'completed',
      search,
      payerName
    } = req.query;

    const query = status === 'all' ? {} : { status };

    // Apply filters
    if (studentId) query.student = studentId;
    if (courseId) query.course = matchCourses(courseId);
    if (paymentMethod) query.paymentMethod = paymentMethod;
    if (paymentFor) query.paymentFor = paymentFor;
    if (payerName) query.payerName = { $regex: payerName, $options: 'i' };
    
    if (startDate || endDate) {
      query.paymentDate = {};
      if (startDate) query.paymentDate.$gte = new Date(startDate);
      if (endDate) query.paymentDate.$lte = new Date(endDate);
    }

    // Search by receipt number, transaction ID, or reference
    if (search) {
      query.$or = [
        { receiptNumber: { $regex: search, $options: 'i' } },
        { transactionId: { $regex: search, $options: 'i' } },
        { paymentReference: { $regex: search, $options: 'i' } },
        { payerName: { $regex: search, $options: 'i' } }
      ];
    }

    const payments = await Payment.find(query)
      .populate({
        path: 'student',
        select: 'admissionNumbers',
        populate: {
          path: 'user',
          select: 'name email'
        }
      })
      .populate('course', 'courseCode name')
      .populate('recordedBy', 'name email')
      .sort({ paymentDate: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Payment.countDocuments(query);

    // Calculate total amount for the filtered results
    const totalAmountResult = await Payment.aggregate([
      { $match: query },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    res.json({
      success: true,
      data: payments,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / parseInt(limit)),
        results: total,
        limit: parseInt(limit)
      },
      summary: {
        totalAmount: totalAmountResult.length > 0 ? totalAmountResult[0].total : 0
      }
    });

  } catch (error) {
    console.error('Get payments error:', error);
    next(errorHandler(500, error.message));
  }
};

// @desc    Get a single payment
// @route   GET /api/payments/:id
// @access  Private
export const getPayment = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate({
        path: 'student',
        select: 'admissionNumbers phone address',
        populate: {
          path: 'user',
          select: 'name email'
        }
      })
      .populate('course', 'courseCode name price')
      .populate('recordedBy', 'name email');

    if (!payment) {
      return next(errorHandler(404, 'Payment not found'));
    }

    res.json({
      success: true,
      data: payment
    });

  } catch (error) {
    console.error('Get payment error:', error);
    next(errorHandler(500, error.message));
  }
};

// @desc    Update a payment
// @route   PUT /api/payments/:id
// @access  Private (Admin only)
export const updatePayment = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { id } = req.params;
    const amount = req.body.amount ? Number(req.body.amount) : undefined;
    const { 
      notes, 
      status, 
      receiptNumber,
      payerName,
      payerRelationship,
      payerContact,
      payerNotes 
    } = req.body;

    const payment = await Payment.findById(id)
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' }
      })
      .populate('course', 'courseCode name')
      .session(session);
    
    if (!payment) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(404, 'Payment not found'));
    }

    // Check for duplicate receipt number if being changed
    if (receiptNumber && receiptNumber !== payment.receiptNumber) {
      const existingReceipt = await Payment.findOne({ 
        receiptNumber: receiptNumber.toUpperCase().trim(),
        _id: { $ne: id },
        // Shares of one split payment may carry the same receipt
        ...(payment.splitGroup ? { splitGroup: { $ne: payment.splitGroup } } : {})
      }).session(session);
      
      if (existingReceipt) {
        await session.abortTransaction();
        session.endSession();
        return next(errorHandler(400, 'Receipt number already exists'));
      }
    }

    // Store old values for comparison
    const oldAmount = payment.amount;
    const oldStatus = payment.status;

    // Track changes for notification
    const changes = [];
    if (amount && amount !== oldAmount) {
      changes.push(`amount changed from KSh ${oldAmount.toLocaleString()} to KSh ${amount.toLocaleString()}`);
      payment.amount = amount;
    }
    if (receiptNumber && receiptNumber !== payment.receiptNumber) {
      changes.push(`receipt number changed from ${payment.receiptNumber} to ${receiptNumber}`);
      payment.receiptNumber = receiptNumber.toUpperCase().trim();
    }
    if (payerName && payerName !== payment.payerName) {
      changes.push(`payer name changed from ${payment.payerName} to ${payerName}`);
      payment.payerName = payerName;
    }
    if (payerRelationship && payerRelationship !== payment.payerRelationship) {
      changes.push(`payer relationship changed from ${payment.payerRelationshipDisplay} to ${payerRelationship}`);
      payment.payerRelationship = payerRelationship;
    }
    if (notes) payment.notes = notes;
    if (payerContact) payment.payerContact = payerContact;
    if (payerNotes) payment.payerNotes = payerNotes;
    if (status && status !== oldStatus) {
      changes.push(`status changed from ${oldStatus} to ${status}`);
      payment.status = status;
    }

    await payment.save({ session });

    // Keep the fee record and the income entry in step with the correction
    if (payment.student && payment.course) {
      await StudentFee.syncCourse(payment.student._id, payment.course._id, session);
    }
    await syncIncomeWithPayment(payment, session);

    await session.commitTransaction();
    session.endSession();

    // Send notifications for updates
    if (changes.length > 0 && payment.student?.user) {
      try {
        // Correcting an old payment is not news to the student
        if (!isPastRecord(payment.paymentDate)) {
          await NotificationService.createNotification({
            recipientId: payment.student.user._id,
            title: '📝 Payment Updated',
            message: `Your payment record has been updated. Changes: ${changes.join(', ')}. If you have questions, please contact the finance office.`,
            type: 'payment',
            actionUrl: '/my-fees'
          });
        }

        await NotificationService.createForRole('admin', {
          title: '📝 Payment Record Updated',
          message: `Payment record for ${payment.student.user.name} was updated by ${req.user.name || 'an admin'}. Changes: ${changes.join(', ')}`,
          type: 'payment',
          actionUrl: `/fees/student/${payment.student._id}`
        });
      } catch (notificationError) {
        console.error('Failed to send update notifications:', notificationError);
      }
    }

    res.json({
      success: true,
      data: payment,
      message: 'Payment updated successfully'
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    console.error('Update payment error:', error);
    next(errorHandler(error.statusCode || 500, error.message));
  }
};

// @desc    Get student fee summary (for dropdown - shows outstanding balances)
// @route   GET /api/payments/student/:studentId/summary
// @access  Private
export const getStudentFeeSummary = async (req, res, next) => {
  try {
    const { studentId } = req.params;

    // Check permissions
    if (req.user.role === 'student') {
      const student = await Student.findOne({ user: req.user._id });
      if (!student || student._id.toString() !== studentId) {
        return next(errorHandler(403, 'Access denied'));
      }
    }

    // Get outstanding balances for dropdown
    const outstandingBalances = await Payment.getStudentOutstandingBalances(studentId);
    
    // Get full payment summary
    const paymentSummary = await Payment.getStudentPaymentSummary(studentId);

    // The reason is a note between staff
    if (req.user.role === 'student') {
      paymentSummary.courses.forEach(course => delete course.feeReason);
    }

    res.json({
      success: true,
      data: {
        outstandingBalances,
        paymentSummary,
        hasOutstanding: outstandingBalances.some(c => c.remainingBalance > 0),
        totalOutstanding: outstandingBalances.reduce((sum, c) => sum + c.remainingBalance, 0)
      }
    });

  } catch (error) {
    console.error('Get student fee summary error:', error);
    next(errorHandler(500, error.message));
  }
};

// @desc    The signed-in student's own fees and payments
// @route   GET /api/payments/my-fees
// @access  Private (Student only)
export const getMyFees = async (req, res, next) => {
  try {
    if (req.user.role !== 'student') {
      return next(errorHandler(403, 'Access denied'));
    }

    // Always the student who is signed in, never one named in the request
    const student = await Student.findOne({ user: req.user._id });
    if (!student) {
      return next(errorHandler(404, 'Your student record was not found. Please contact the office.'));
    }

    const [summary, admissionNumbers, payments] = await Promise.all([
      Payment.getStudentPaymentSummary(student._id),
      getStudentAdmissionNumbers(student._id),
      Payment.find({ student: student._id, status: 'completed' })
        .select('amount paymentDate paymentMethod transactionId receiptNumber course')
        .populate('course', 'name')
        .sort({ paymentDate: -1, createdAt: -1 })
    ]);

    res.json({
      success: true,
      data: {
        totalFees: summary.totalFees,
        totalPaid: summary.totalPaid,
        totalBalance: summary.totalBalance,
        // The normal price and the reason for a different one are for staff only
        courses: summary.courses.map(({ normalPrice: _normalPrice, feeReason: _feeReason, ...course }) => ({
          ...course,
          admissionNumber: admissionNumbers.find(n => String(n.course) === String(course.courseId))?.admissionNumber
        })),
        payments: payments.map(p => ({
          _id: p._id,
          amount: p.amount,
          paymentDate: p.paymentDate,
          paymentMethod: p.paymentMethod,
          transactionId: p.transactionId,
          receiptNumber: p.receiptNumber,
          courseName: p.course?.name
        }))
      }
    });
  } catch (error) {
    console.error('Get my fees error:', error);
    next(errorHandler(500, error.message));
  }
};

// @desc    Delete a payment
// @route   DELETE /api/payments/:id
// @access  Private (Admin only)
export const deletePayment = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { id } = req.params;

    const payment = await Payment.findById(id)
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' }
      })
      .populate('course', 'courseCode name')
      .session(session);
    
    if (!payment) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(404, 'Payment not found'));
    }

    const studentName = payment.student?.user?.name || 'Student';
    const amount = payment.amount;
    const courseName = payment.course?.name || 'Course';
    const receiptNumber = payment.receiptNumber;

    await syncIncomeWithPayment(payment, session, { removed: true });
    await payment.deleteOne({ session });
    if (payment.student && payment.course) {
      await StudentFee.syncCourse(payment.student._id, payment.course._id, session);
    }

    await session.commitTransaction();
    session.endSession();

    // Send notifications
    try {
      await NotificationService.createForRole('admin', {
        title: '🗑️ Payment Record Deleted',
        message: `Payment of KSh ${amount.toLocaleString()} (Receipt: ${receiptNumber}) from ${studentName} for ${courseName} was deleted by ${req.user.name || 'an admin'}.`,
        type: 'payment',
        actionUrl: '/fees/history'
      });

      if (payment.student?.user && !isPastRecord(payment.paymentDate)) {
        await NotificationService.createNotification({
          recipientId: payment.student.user._id,
          title: '⚠️ Payment Record Removed',
          message: `Your payment record of KSh ${amount.toLocaleString()} (Receipt: ${receiptNumber}) for ${courseName} has been removed from the system. If you believe this is an error, please contact the finance office immediately.`,
          type: 'alert',
          actionUrl: '/my-fees'
        });
      }
    } catch (notificationError) {
      console.error('Failed to send deletion notifications:', notificationError);
    }

    res.json({
      success: true,
      message: 'Payment deleted successfully'
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    console.error('Delete payment error:', error);
    next(errorHandler(error.statusCode || 500, error.message));
  }
};

// @desc    Get payment statistics
// @route   GET /api/payments/stats
// @access  Private (Admin, Instructor)
export const getPaymentStats = async (req, res, next) => {
  try {
    const { startDate, endDate, courseId } = req.query;

    const stats = await Payment.getPaymentStats(startDate, endDate, courseId);

    res.json({
      success: true,
      data: stats[0] || {
        totalStats: [{ totalAmount: 0, totalPayments: 0, averageAmount: 0, minAmount: 0, maxAmount: 0 }],
        byMethod: [],
        byRelationship: [],
        byDay: [],
        byMonth: [],
        recentPayments: []
      }
    });

  } catch (error) {
    console.error('Get payment stats error:', error);
    next(errorHandler(500, error.message));
  }
};

// @desc    Export payments as CSV
// @route   GET /api/payments/export
// @access  Private (Admin)
export const exportPayments = async (req, res, next) => {
  try {
    const {
      startDate,
      endDate,
      paymentMethod,
      courseId,
      format = 'csv'
    } = req.query;

    const query = { status: 'completed' };
    
    if (startDate || endDate) {
      query.paymentDate = {};
      if (startDate) query.paymentDate.$gte = new Date(startDate);
      if (endDate) query.paymentDate.$lte = new Date(endDate);
    }
    
    if (paymentMethod) query.paymentMethod = paymentMethod;
    if (courseId) query.course = courseId;

    const payments = await Payment.find(query)
      .populate({
        path: 'student',
        populate: {
          path: 'user',
          select: 'name email'
        }
      })
      .populate('course', 'courseCode name')
      .sort({ paymentDate: -1 });

    // Prepare CSV data with new fields
    const csvData = payments.map(p => ({
      'Date': new Date(p.paymentDate).toLocaleDateString(),
      'Receipt Number': p.receiptNumber,
      'Student Name': p.student?.user?.name || 'N/A',
      'Admission Number': getAdmissionNumber(p.student, p.course),
      'Course Code': p.course?.courseCode || 'N/A',
      'Course Name': p.course?.name || 'N/A',
      'Amount': p.amount,
      'Payment Method': p.paymentMethodDisplay,
      'Purpose': p.paymentForDisplay,
      'Payer Name': p.payerName,
      'Payer Relationship': p.payerRelationshipDisplay,
      'Payer Contact': p.payerContact || 'N/A',
      'Transaction ID': p.transactionId || 'N/A',
      'Reference': p.paymentReference || 'N/A',
      'Notes': p.notes || ''
    }));

    if (format === 'csv') {
      const { Parser } = await import('json2csv');
      const parser = new Parser();
      const csv = parser.parse(csvData);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition', 
        `attachment; filename=payments_export_${new Date().toISOString().split('T')[0]}.csv`
      );
      return res.send(csv);
    }

    res.json({
      success: true,
      data: csvData
    });

  } catch (error) {
    console.error('Export payments error:', error);
    next(errorHandler(500, error.message));
  }
};

// @desc    Send overdue fee reminder to student
// @route   POST /api/payments/student/:studentId/remind
// @access  Private (Admin only)
export const sendOverdueReminder = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { courseId, customMessage } = req.body;

    const student = await Student.findById(studentId).populate('user', 'name email');
    if (!student) {
      return next(errorHandler(404, 'Student not found'));
    }

    const outstandingBalances = await Payment.getStudentOutstandingBalances(studentId);
    
    let targetCourses = outstandingBalances;
    if (courseId) {
      targetCourses = targetCourses.filter(c => c.courseId.toString() === courseId);
    }

    const overdueCourses = targetCourses.filter(c => c.remainingBalance > 0);
    
    if (overdueCourses.length === 0) {
      return next(errorHandler(400, 'No outstanding fees found for this student'));
    }

    const totalOutstanding = overdueCourses.reduce((sum, c) => sum + c.remainingBalance, 0);
    const courseList = overdueCourses.map(c => `${c.courseName}: KSh ${c.remainingBalance.toLocaleString()}`).join('\n');

    const message = customMessage || `Dear ${student.user.name},\n\nThis is a friendly reminder that you have outstanding fee balances for the following courses:\n\n${courseList}\n\nTotal Outstanding: KSh ${totalOutstanding.toLocaleString()}\n\nPlease make your payment as soon as possible to avoid any disruptions.\n\nThank you for your prompt attention to this matter.\n\n- Finance Office, Serian Institute`;

    await NotificationService.createNotification({
      recipientId: student.user._id,
      title: '💰 Fee Payment Reminder',
      message: message,
      type: 'alert',
      actionUrl: '/my-fees'
    });

    await NotificationService.createForRole('admin', {
      title: '📧 Fee Reminder Sent',
      message: `Fee reminder sent to ${student.user.name} for ${overdueCourses.length} course(s). Total outstanding: KSh ${totalOutstanding.toLocaleString()}`,
      type: 'payment',
      actionUrl: `/students/${studentId}`
    });

    res.json({
      success: true,
      message: `Reminder sent to ${student.user.name}`,
      data: {
        studentName: student.user.name,
        coursesNotified: overdueCourses.length,
        totalOutstanding
      }
    });

  } catch (error) {
    console.error('Send overdue reminder error:', error);
    next(errorHandler(500, error.message));
  }
};