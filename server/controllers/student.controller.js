// backend/controllers/student.controller.js - COMPLETE UPDATED VERSION

import crypto from 'crypto';

import Student from '../models/student.model.js';
import User from '../models/user.model.js';
import Enrollment from '../models/enrollment.model.js';
import Referral from '../models/referral.model.js';
import StudentFee from '../models/studentFee.model.js';
import { errorHandler } from '../utils/error.js';
import mongoose from 'mongoose';
import NotificationService from '../services/notificationService.js';
import { hasAnyAdmissionNumber, getStudentAdmissionNumbers } from '../services/admissionNumberService.js';

// @desc    Get all students with pagination and search
// @route   GET /api/students
export const getStudents = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = '', category = '', status = '' } = req.query;
    
    const query = {};
    
    if (category) query.studentCategory = category;
    if (status) query.status = status;
    
    if (search) {
      const users = await User.find({
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ]
      }).select('_id');
      
      const userIds = users.map(user => user._id);
      
      query.$or = [
        { 'admissionNumbers.admissionNumber': { $regex: search, $options: 'i' } },
        { user: { $in: userIds } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const students = await Student.find(query)
      .populate('user', 'name email role')
      .populate('referredBy', 'referrerName referrerType')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    // What each still owes, for staff only
    const fees = req.user.role === 'student' ? [] : await StudentFee
      .find({ student: { $in: students.map(s => s._id) } }).select('student totalBalance').lean();
    const balances = new Map(fees.map(fee => [fee.student.toString(), fee.totalBalance]));

    const studentsWithStatus = await Promise.all(
      students.map(async (student) => {
        const hasEnrollments = await hasAnyAdmissionNumber(student._id);
        const admissionNumbers = await getStudentAdmissionNumbers(student._id);
        const activeEnrollments = await Enrollment.countDocuments({
          student: student._id,
          status: 'enrolled'
        });
        
        let displayStatus = 'not enrolled';
        if (student.status === 'graduated' || student.studentCategory === 'graduated') {
          displayStatus = 'graduated';
        } else if (hasEnrollments && activeEnrollments > 0) {
          displayStatus = 'enrolled';
        } else if (hasEnrollments && activeEnrollments === 0) {
          displayStatus = 'completed';
        }
        
        return {
          ...student.toObject(),
          ...(req.user.role !== 'student' && { feeBalance: balances.get(student._id.toString()) || 0 }),
          hasEnrollments,
          admissionNumbers,
          activeEnrollments,
          displayStatus,
          displayAdmissionNumbers: admissionNumbers.map(a => a.admissionNumber).join(', ') || 'None'
        };
      })
    );

    const total = await Student.countDocuments(query);

    res.json({
      success: true,
      data: studentsWithStatus,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        results: total
      }
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get single student with enrollments
// @route   GET /api/students/:id
export const getStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('user', 'name email role')
      .populate('referredBy', 'referrerName referrerType referrerCode');

    if (!student) {
      return next(errorHandler(404, 'Student not found'));
    }

    const enrollments = await Enrollment.find({ 
      student: student._id,
      status: { $in: ['enrolled', 'completed'] }
    })
    .populate({
      path: 'course',
      select: 'courseCode name price duration intakeMonth intakeYear'
    })
    .select('admissionNumber course enrollmentDate status completedDate grade');

    const allAdmissionNumbers = await getStudentAdmissionNumbers(student._id);
    const activeEnrollments = enrollments.filter(e => e.status === 'enrolled');
    const completedEnrollments = enrollments.filter(e => e.status === 'completed');

    const studentWithEnrollments = student.toObject();
    studentWithEnrollments.enrollments = enrollments.map(e => ({
      admissionNumber: e.admissionNumber,
      courseId: e.course._id,
      courseCode: e.course.courseCode,
      courseName: e.course.name,
      coursePrice: e.course.price,
      courseDuration: e.course.duration,
      intakeMonth: e.course.intakeMonth,
      intakeYear: e.course.intakeYear,
      enrollmentDate: e.enrollmentDate,
      status: e.status,
      completedAt: e.completedDate,
      grade: e.grade
    }));
    studentWithEnrollments.admissionNumbers = allAdmissionNumbers;
    studentWithEnrollments.hasEnrollments = allAdmissionNumbers.length > 0;
    studentWithEnrollments.activeEnrollmentsCount = activeEnrollments.length;
    studentWithEnrollments.completedEnrollmentsCount = completedEnrollments.length;
    
    let enrollmentStatus = 'not enrolled';
    if (student.status === 'graduated' || student.studentCategory === 'graduated') {
      enrollmentStatus = 'graduated';
    } else if (activeEnrollments.length > 0) {
      enrollmentStatus = 'enrolled';
    } else if (completedEnrollments.length > 0 && activeEnrollments.length === 0) {
      enrollmentStatus = 'completed';
    }
    studentWithEnrollments.enrollmentStatus = enrollmentStatus;

    res.json({
      success: true,
      data: studentWithEnrollments
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Create new student with notifications and referral tracking
// @route   POST /api/students
export const createStudent = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { 
      name, 
      role, 
      referralCode,
      isHistoricalRecord,
      historicalEnrollmentDate,
      ...studentData 
    } = req.body;
    delete studentData.admissionNumbers; // only enrolling gives a number

    // A past student's email, phone and date of birth may not be known. They get a
    // password nobody has seen; with an email, they can set their own through
    // "Forgot password".
    const email = studentData.email?.trim() || undefined;
    const password = studentData.password ||
      (isHistoricalRecord ? crypto.randomBytes(24).toString('hex') : undefined);
    delete studentData.email;
    delete studentData.password;
    if (!studentData.dateOfBirth) delete studentData.dateOfBirth;

    if (!name || !password || (!email && !isHistoricalRecord)) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, 'Name, email, and password are required'));
    }

    if (!studentData.gender || (!isHistoricalRecord && (!studentData.phone || !studentData.dateOfBirth))) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, isHistoricalRecord
        ? 'Gender is required'
        : 'Date of birth, gender, and phone are required'));
    }

    const existingUser = email && await User.findOne({ email }).session(session);
    if (existingUser) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, 'User with this email already exists'));
    }

    const [user] = await User.create([{
      name,
      email,
      password,
      role: 'student'
    }], { session });

    if (studentData.dateOfBirth && typeof studentData.dateOfBirth === 'string') {
      studentData.dateOfBirth = new Date(studentData.dateOfBirth);
    }

    let referredBy = null;
    if (referralCode) {
      const referrer = await Referral.findOne({ referrerCode: referralCode.toUpperCase() }).session(session);
      if (referrer) {
        referredBy = referrer._id;
        studentData.referredBy = referredBy;
        studentData.referralSource = referrer.referrerType;
      }
    }

    if (isHistoricalRecord) {
      studentData.isHistoricalRecord = true;
      studentData.historicalEnrollmentDate = historicalEnrollmentDate ? new Date(historicalEnrollmentDate) : null;
    }

    const [student] = await Student.create([{
      user: user._id,
      ...studentData,
    }], { session });

    if (referredBy) {
      const referrer = await Referral.findById(referredBy).session(session);
      if (referrer && !referrer.studentsReferred.includes(student._id)) {
        referrer.studentsReferred.push(student._id);
        await referrer.save({ session });
      }
    }

    await session.commitTransaction();
    session.endSession();

    const populatedStudent = await Student.findById(student._id)
      .populate('user', 'name email role')
      .populate('referredBy', 'referrerName referrerType');

    // Entering a past student tells nobody
    if (!isHistoricalRecord) try {
      await NotificationService.createForRole('admin', {
        title: '🎓 New Student Created',
        message: `${name} has been registered. They get an admission number when enrolled in a course.`,
        type: 'student',
        actionUrl: `/students/${populatedStudent._id}`
      });

      const currentDate = new Date().toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
      
      await NotificationService.createNotification({
        recipientId: user._id,
        title: '🎉 Welcome to Serian College!',
        message: `Hello ${name}! Your student account has been successfully created on ${currentDate}. You are currently not enrolled in any course. You will receive an admission number when you are enrolled in a course. Welcome to our learning community! 🚀`,
        type: 'student',
        actionUrl: '/dashboard'
      });
    } catch (notificationError) {
      console.error('Failed to send notifications:', notificationError);
    }

    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      data: {
        ...populatedStudent.toObject(),
        enrollmentStatus: 'not enrolled',
        hasEnrollments: false,
        admissionNumbers: [],
        isHistoricalRecord: isHistoricalRecord || false
      }
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return next(errorHandler(400, errors.join(', ')));
    }
    
    console.error('Student creation error:', error);
    next(errorHandler(400, error.message));
  }
};

// @desc    Update student with notifications
// @route   PUT /api/students/:id
export const updateStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return next(errorHandler(404, 'Student not found'));
    }

    const { name, email, status, studentCategory, graduationDate, ...studentData } = req.body;
    delete studentData.admissionNumbers; // only enrolling gives a number
    if (!studentData.dateOfBirth) {
      if ('dateOfBirth' in studentData && !student.isHistoricalRecord) {
        return next(errorHandler(400, 'Date of birth is required'));
      }
      delete studentData.dateOfBirth;
    }

    if ('phone' in studentData && !studentData.phone && !student.isHistoricalRecord) {
      return next(errorHandler(400, 'Phone number is required'));
    }

    const changes = [];
    let wasMarkedGraduated = false;
    
    if (name || email) {
      const userUpdate = {};
      if (name && name !== student.user?.name) {
        userUpdate.name = name;
        changes.push(`Name updated to: ${name}`);
      }
      if (email && email !== student.user?.email) {
        userUpdate.email = email;
        changes.push(`Email updated to: ${email}`);
      }
      
      if (Object.keys(userUpdate).length > 0) {
        await User.findByIdAndUpdate(student.user, userUpdate, { 
          new: true, 
          runValidators: true 
        });
      }
    }

    if (status && status !== student.status) {
      if (status === 'graduated') {
        wasMarkedGraduated = true;
        changes.push(`Student marked as graduated`);
      } else {
        changes.push(`Status changed from ${student.status} to ${status}`);
      }
    }
    
    if (studentCategory && studentCategory !== student.studentCategory) {
      changes.push(`Student category changed from ${student.studentCategory} to ${studentCategory}`);
    }
    
    if (graduationDate && !student.graduationDate) {
      changes.push(`Graduation date set to ${new Date(graduationDate).toLocaleDateString()}`);
    }

    if (studentData.gender && studentData.gender !== student.gender) {
      changes.push(`Gender updated to: ${studentData.gender}`);
    }
    if (studentData.phone && studentData.phone !== student.phone) {
      changes.push(`Phone updated to: ${studentData.phone}`);
    }

    // Graduated is kept in two places, so change both together
    const noLongerGraduated = status && status !== 'graduated' && student.status === 'graduated';
    const newCategory = studentCategory ||
      (wasMarkedGraduated ? 'graduated' : noLongerGraduated ? 'current' : undefined);

    const updatedStudent = await Student.findByIdAndUpdate(
      req.params.id,
      { 
        ...studentData, 
        status, 
        studentCategory: newCategory,
        graduationDate: noLongerGraduated
          ? null
          : graduationDate || student.graduationDate || (wasMarkedGraduated ? new Date() : null)
      },
      { new: true, runValidators: true }
    ).populate('user', 'name email role').populate('referredBy', 'referrerName');

    if (wasMarkedGraduated) {
      await Enrollment.updateMany(
        { student: student._id, status: 'enrolled' },
        { 
          $set: { 
            status: 'completed', 
            completedDate: new Date(),
            completionNotes: 'Student graduated'
          }
        }
      );
    }

    if (changes.length > 0 && !student.isHistoricalRecord) {
      try {
        await NotificationService.createForRole('admin', {
          title: '📝 Student Profile Updated',
          message: `${updatedStudent.user.name}'s profile was updated by ${req.user.name || 'an admin'}. Changes: ${changes.join(', ')}`,
          type: 'student',
          actionUrl: `/students/${updatedStudent._id}`
        });

        await NotificationService.createNotification({
          recipientId: student.user,
          title: wasMarkedGraduated ? '🎓 Congratulations on Your Graduation!' : '🔔 Your Profile Has Been Updated',
          message: wasMarkedGraduated 
            ? `Congratulations ${updatedStudent.user.name}! You have been marked as graduated. Your admission numbers remain valid for verification purposes. Wishing you all the best in your future endeavors! 🎓`
            : `Your student profile has been updated. Changes made: ${changes.join(', ')}. If you didn't request these changes, please contact administration.`,
          type: 'student',
          actionUrl: `/students/${updatedStudent._id}`
        });
      } catch (notificationError) {
        console.error('Failed to send update notifications:', notificationError);
      }
    }

    res.json({
      success: true,
      message: wasMarkedGraduated ? 'Student marked as graduated successfully' : 'Student updated successfully',
      data: updatedStudent
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return next(errorHandler(400, errors.join(', ')));
    }
    next(errorHandler(400, error.message));
  }
};

// @desc    Delete student with notifications
// @route   DELETE /api/students/:id
export const deleteStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('user', 'name email');
    
    if (!student) {
      return next(errorHandler(404, 'Student not found'));
    }

    const enrollmentCount = await Enrollment.countDocuments({ student: student._id });
    if (enrollmentCount > 0) {
      return next(errorHandler(400, `Cannot delete student with ${enrollmentCount} enrollment(s). Please remove student from all courses first.`));
    }

    // The login may already be gone, so use the stored id rather than the populated user
    const userId = student.populated('user');
    const studentName = student.user?.name || 'Unknown';
    const studentEmail = student.user?.email || 'no login';

    if (student.referredBy) {
      // Found and saved, rather than changed in place, so that what they earned is worked out again
      const referrer = await Referral.findById(student.referredBy);
      if (referrer) {
        referrer.studentsReferred.pull(student._id);
        await referrer.save();
      }
    }

    await User.findByIdAndDelete(userId);
    await Student.findByIdAndDelete(req.params.id);

    try {
      await NotificationService.createForRole('admin', {
        title: '🗑️ Student Account Deleted',
        message: `Student account for ${studentName} (Email: ${studentEmail}) was permanently deleted by ${req.user.name || 'an admin'}.`,
        type: 'student',
        actionUrl: '/students'
      });
    } catch (notificationError) {
      console.error('Failed to send deletion notifications:', notificationError);
    }

    res.json({
      success: true,
      message: 'Student deleted successfully'
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get student statistics (for dashboard)
// @route   GET /api/students/stats
export const getStudentStats = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'instructor') {
      return next(errorHandler(403, 'Access denied'));
    }

    const stats = await Student.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const categoryStats = await Student.aggregate([
      {
        $group: {
          _id: '$studentCategory',
          count: { $sum: 1 }
        }
      }
    ]);

    const total = await Student.countDocuments();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayStudents = await Student.countDocuments({
      createdAt: { $gte: today }
    });

    const enrolledStudents = await Enrollment.distinct('student', { status: 'enrolled' });
    const graduatedStudents = await Student.countDocuments({ 
      $or: [
        { status: 'graduated' },
        { studentCategory: 'graduated' }
      ]
    });
    
    const notEnrolledCount = total - enrolledStudents.length - graduatedStudents;

    const formattedStats = {
      total,
      enrolled: enrolledStudents.length,
      graduated: graduatedStudents,
      notEnrolled: notEnrolledCount,
      today: todayStudents,
      byStatus: stats.reduce((acc, stat) => {
        acc[stat._id] = stat.count;
        return acc;
      }, {}),
      byCategory: categoryStats.reduce((acc, stat) => {
        acc[stat._id] = stat.count;
        return acc;
      }, {})
    };

    res.json({
      success: true,
      data: formattedStats
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get student count (optimized for sidebar)
// @route   GET /api/students/count
export const getStudentCount = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'instructor') {
      return res.json({
        success: true,
        data: { count: 0 }
      });
    }

    const total = await Student.countDocuments();
    const enrolled = await Enrollment.distinct('student', { status: 'enrolled' });
    const graduated = await Student.countDocuments({ 
      $or: [
        { status: 'graduated' },
        { studentCategory: 'graduated' }
      ]
    });
    const notEnrolled = total - enrolled.length - graduated;

    res.json({
      success: true,
      data: { 
        total,
        enrolled: enrolled.length,
        graduated,
        notEnrolled
      }
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get students not enrolled in a specific course (for enrollment)
// @route   GET /api/students/available/:courseId
export const getAvailableStudents = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    // Typed text is matched as it is, so "+254" or "(" cannot break the search
    const search = (req.query.search || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const course = await mongoose.model('Course').findById(courseId);
    
    if (!course) {
      return next(errorHandler(404, 'Course not found'));
    }

    const enrollments = await Enrollment.find({ 
      course: courseId,
      status: { $in: ['enrolled', 'completed'] }
    }).select('student');

    const enrolledStudentIds = enrollments.map(e => e.student);

    const query = {
      // A graduate can come back for another course
      _id: { $nin: enrolledStudentIds }
    };

    if (search) {
      const users = await User.find({
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ]
      }).select('_id');

      const userIds = users.map(user => user._id);
      
      query.$or = [
        { 'admissionNumbers.admissionNumber': { $regex: search, $options: 'i' } },
        { user: { $in: userIds } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const students = await Student.find(query)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(50);

    const studentsWithStatus = await Promise.all(
      students.map(async (student) => {
        const hasEnrollments = await hasAnyAdmissionNumber(student._id);
        const admissionNumbers = await getStudentAdmissionNumbers(student._id);
        
        return {
          ...student.toObject(),
          hasEnrollments,
          enrollmentStatus: hasEnrollments ? 'has other enrollments' : 'not enrolled',
          existingAdmissionNumbers: admissionNumbers.map(a => a.admissionNumber)
        };
      })
    );

    res.json({
      success: true,
      data: studentsWithStatus,
      count: studentsWithStatus.length
    });

  } catch (error) {
    next(errorHandler(500, error.message));
  } 
};

// @desc    Get student with enrollments (for student dashboard)
// @route   GET /api/students/:id/with-enrollments
export const getStudentWithEnrollments = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('user', 'name email role')
      .populate('referredBy', 'referrerName referrerType');

    if (!student) {
      return next(errorHandler(404, 'Student not found'));
    }

    const enrollments = await Enrollment.find({ 
      student: student._id,
      status: { $in: ['enrolled', 'completed'] }
    })
    .populate({
      path: 'course',
      select: 'courseCode name price _id instructor duration intakeMonth intakeYear',
      populate: {
        path: 'instructor',
        select: 'name email'
      }
    })
    .select('admissionNumber course enrollmentDate status completedDate grade');

    const studentWithEnrollments = student.toObject();
    studentWithEnrollments.enrollments = enrollments.map(e => ({
      admissionNumber: e.admissionNumber,
      courseId: e.course._id,
      courseCode: e.course.courseCode,
      courseName: e.course.name,
      coursePrice: e.course.price,
      courseDuration: e.course.duration,
      intakeMonth: e.course.intakeMonth,
      intakeYear: e.course.intakeYear,
      instructor: e.course.instructor,
      enrollmentDate: e.enrollmentDate,
      status: e.status,
      completedAt: e.completedDate,
      grade: e.grade
    }));
    studentWithEnrollments.hasEnrollments = enrollments.length > 0;
    studentWithEnrollments.activeEnrollments = enrollments.filter(e => e.status === 'enrolled').length;
    studentWithEnrollments.completedEnrollments = enrollments.filter(e => e.status === 'completed').length;
    
    let enrollmentStatus = 'not enrolled';
    if (student.status === 'graduated' || student.studentCategory === 'graduated') {
      enrollmentStatus = 'graduated';
    } else if (studentWithEnrollments.activeEnrollments > 0) {
      enrollmentStatus = 'enrolled';
    } else if (studentWithEnrollments.completedEnrollments > 0 && studentWithEnrollments.activeEnrollments === 0) {
      enrollmentStatus = 'completed';
    }
    studentWithEnrollments.enrollmentStatus = enrollmentStatus;

    res.json({
      success: true,
      data: studentWithEnrollments
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Mark student as graduated
// @route   PUT /api/students/:id/graduated
export const markAsGraduated = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { id } = req.params;
    const { graduationDate, graduationRemarks } = req.body;

    const student = await Student.findById(id).session(session);
    if (!student) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(404, 'Student not found'));
    }

    if (student.status === 'graduated') {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, 'Student is already marked as graduated'));
    }

    await Enrollment.updateMany(
      { student: id, status: 'enrolled' },
      { 
        $set: { 
          status: 'completed', 
          completedDate: graduationDate || new Date(),
          completionNotes: graduationRemarks || 'Student graduated'
        }
      },
      { session }
    );

    student.status = 'graduated';
    student.studentCategory = 'graduated';
    student.graduationDate = graduationDate || new Date();
    student.graduationRemarks = graduationRemarks || '';
    await student.save({ session });

    await session.commitTransaction();
    session.endSession();

    const allAdmissionNumbers = await getStudentAdmissionNumbers(id);

    try {
      await NotificationService.createNotification({
        recipientId: student.user,
        title: '🎓 Congratulations on Your Graduation!',
        message: `Dear ${student.user?.name}, congratulations on your graduation from Serian College! Your admission numbers (${allAdmissionNumbers.map(a => a.admissionNumber).join(', ')}) will remain valid for verification. Wishing you success in all your future endeavors! 🎓`,
        type: 'student',
        actionUrl: `/students/${student._id}`
      });

      await NotificationService.createForRole('admin', {
        title: '🎓 Student Graduated',
        message: `${student.user?.name} has been marked as graduated. ${allAdmissionNumbers.length} course(s) completed.`,
        type: 'student',
        actionUrl: `/students/${student._id}`
      });
    } catch (notificationError) {
      console.error('Failed to send graduation notifications:', notificationError);
    }

    res.json({
      success: true,
      message: 'Student marked as graduated successfully',
      data: {
        student,
        admissionNumbers: allAdmissionNumbers,
        graduationDate: student.graduationDate
      }
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    console.error('Mark as graduated error:', error);
    next(errorHandler(500, error.message));
  }
};

// Keep existing fee-related functions (getStudentFees, getAllStudentsFeeStatus)
// ... (these remain unchanged from your original code)

// @desc    Get student fee summary (for student dashboard)
// @route   GET /api/students/:id/fees
export const getStudentFees = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user.role === 'student') {
      const student = await Student.findOne({ user: req.user._id });
      if (!student || student._id.toString() !== id) {
        return next(errorHandler(403, 'Access denied'));
      }
    } else if (!['admin', 'instructor'].includes(req.user.role)) {
      return next(errorHandler(403, 'Access denied'));
    }

    const StudentFee = mongoose.model('StudentFee');
    const Payment = mongoose.model('Payment');

    let studentFee = await StudentFee.findOne({ student: id })
      .populate({
        path: 'courses.course',
        select: 'courseCode name price duration instructor status intakeMonth intakeYear'
      });

    if (!studentFee) {
      studentFee = await StudentFee.create({
        student: id,
        courses: []
      });
    }

    const recentPayments = await Payment.find({ student: id })
      .populate('course', 'courseCode name intakeMonth intakeYear')
      .sort({ paymentDate: -1 })
      .limit(5);

    res.json({
      success: true,
      data: {
        summary: studentFee.paymentSummary,
        courses: studentFee.courseBreakdown,
        recentPayments: recentPayments.map(p => ({
          id: p._id,
          amount: p.amount,
          formattedAmount: `KSh ${p.amount.toLocaleString()}`,
          date: p.paymentDate,
          course: p.course?.name,
          courseCode: p.course?.courseCode,
          intakeMonth: p.course?.intakeMonth,
          intakeYear: p.course?.intakeYear,
          method: p.paymentMethodDisplay || p.paymentMethod,
          purpose: p.paymentForDisplay || p.paymentFor
        }))
      }
    });

  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get all students with fee status (for admin)
// @route   GET /api/students/fees/overview
export const getAllStudentsFeeStatus = async (req, res, next) => {
  try {
    const { status, courseId, search } = req.query;

    const StudentFee = mongoose.model('StudentFee');
    
    let filters = {};
    if (status) filters.status = status;

    let summaries = await StudentFee.getAllFeeSummaries(filters);

    if (courseId) {
      const enrollments = await Enrollment.find({ 
        course: courseId, 
        status: 'enrolled' 
      }).select('student');
      
      const enrolledStudentIds = enrollments.map(e => e.student.toString());
      summaries = summaries.filter(s => 
        enrolledStudentIds.includes(s.studentId.toString())
      );
    }

    if (search) {
      const searchLower = search.toLowerCase();
      summaries = summaries.filter(s =>
        s.studentName.toLowerCase().includes(searchLower) ||
        s.admissionNumbers?.some(n => n.admissionNumber.toLowerCase().includes(searchLower))
      );
    }

    const stats = {
      totalStudents: summaries.length,
      totalFees: summaries.reduce((sum, s) => sum + s.totalFees, 0),
      totalPaid: summaries.reduce((sum, s) => sum + s.totalPaid, 0),
      totalBalance: summaries.reduce((sum, s) => sum + s.totalBalance, 0),
      averagePercentage: summaries.length > 0
        ? Math.round(summaries.reduce((sum, s) => sum + s.overallPercentage, 0) / summaries.length)
        : 0,
      byStatus: {
        fullyPaid: summaries.filter(s => s.totalBalance === 0).length,
        partial: summaries.filter(s => s.totalPaid > 0 && s.totalBalance > 0).length,
        unpaid: summaries.filter(s => s.totalPaid === 0 && s.totalBalance > 0).length
      }
    };

    res.json({
      success: true,
      data: {
        stats,
        students: summaries
      }
    });

  } catch (error) {
    next(errorHandler(500, error.message));
  }
};