// backend/controllers/enrollment.controller.js - COMPLETE VERSION

import StudentFee from '../models/studentFee.model.js';
import { FEE_STATUS_LABELS, LEFT_REASONS, readAgreedFee } from '../utils/feeStatus.js';
import Enrollment from '../models/enrollment.model.js';
import Course from '../models/course.model.js';
import Student from '../models/student.model.js';
import User from '../models/user.model.js';
import Referral from '../models/referral.model.js';
import { errorHandler } from '../utils/error.js';
import mongoose from 'mongoose';
import NotificationService from '../services/notificationService.js';
import { isPastRecord, readPastDate } from '../utils/pastRecords.js';
import { getCourseFeeRows } from './course.controller.js';
import { 
  generateAdmissionNumber, 
  getStudentAdmissionNumbers,
  hasAnyAdmissionNumber,
  getCourseEnrollmentStats,
  validateAdmissionNumber
} from '../services/admissionNumberService.js';

// @desc    Enroll student in course (with historical date support and referral tracking).
//          Someone whose training is over is added in one go: send `status`
//          (completed or dropped), `leftReason` if dropped, and `endDate`.
// @route   POST /api/enrollments
export const enrollStudent = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { 
      studentId, 
      courseId, 
      notes, 
      enrollmentDate,
      referralCode,
      agreedFee,
      status = 'enrolled',
      leftReason,
      endDate
    } = req.body;
    const enrolledBy = req.user._id;

    if (!studentId || !courseId) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, 'Student ID and Course ID are required'));
    }

    // Only when this student pays something other than the normal fee
    const agreed = agreedFee === undefined || agreedFee === null ? null : readAgreedFee(req.body);
    if (agreed?.error) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, agreed.error));
    }

    const refuse = async (message) => {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, message));
    };

    if (!['enrolled', 'completed', 'dropped'].includes(status)) {
      return refuse('Choose whether the student is still training, completed, terminated or discontinued');
    }
    if (status === 'dropped' && !LEFT_REASONS.includes(leftReason)) {
      return refuse('Choose Terminated or Discontinued');
    }
    const joined = readPastDate(enrollmentDate, 'Enrollment date');
    if (joined.error) return refuse(joined.error);
    const finalEnrollmentDate = joined.date;

    const isOver = status !== 'enrolled';
    if (isOver && !endDate) return refuse('Enter the date the training ended');
    const ended = isOver
      ? readPastDate(endDate, 'The end date', { notBefore: finalEnrollmentDate, notBeforeLabel: 'the enrollment date' })
      : {};
    if (ended.error) return refuse(ended.error);
    const outcome = {
      status,
      completedDate: status === 'completed' ? ended.date : undefined,
      droppedDate: status === 'dropped' ? ended.date : undefined,
      leftReason: status === 'dropped' ? leftReason : undefined
    };

    const student = await Student.findById(studentId)
      .populate('user', 'name email')
      .session(session);
    
    if (!student) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(404, 'Student not found'));
    }

    const course = await Course.findById(courseId)
      .populate('instructor', 'name email')
      .session(session);
    
    if (!course) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(404, 'Course not found'));
    }

    if (course.status === 'completed' && !isOver) {
      return refuse('This course is completed. Say whether the student completed it, was terminated or discontinued');
    }
    if (!['active', 'completed'].includes(course.status)) {
      return refuse('Cannot enroll in inactive course');
    }

    const existingEnrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
      status: { $in: ['enrolled', 'completed'] }
    }).session(session);

    if (existingEnrollment) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, 'Student is already enrolled in this course'));
    }

    if (referralCode) {
      const referrer = await Referral.findOne({ referrerCode: referralCode.toUpperCase() }).session(session);
      if (referrer && !student.referredBy) {
        student.referredBy = referrer._id;
        student.referralSource = referrer.referrerType;
        await student.save({ session });
        
        if (!referrer.studentsReferred.includes(student._id)) {
          referrer.studentsReferred.push(student._id);
          await referrer.save({ session });
        }
      }
    }

    const existingHistorical = await Enrollment.findOne({
      student: studentId,
      course: courseId,
      status: { $in: ['dropped', 'completed'] }
    }).session(session);

    let enrollment;
    let isReenrollment = false;
    let admissionNumber;

    if (existingHistorical) {
      admissionNumber = existingHistorical.admissionNumber;
      isReenrollment = true;
      
      existingHistorical.set(outcome);
      existingHistorical.enrollmentDate = finalEnrollmentDate;
      existingHistorical.notes = notes || existingHistorical.notes;
      existingHistorical.enrolledBy = enrolledBy;
      
      await existingHistorical.save({ session });
      enrollment = existingHistorical;
    } else {
      admissionNumber = await generateAdmissionNumber(courseId, finalEnrollmentDate, session);
      
      const enrolledCount = await Enrollment.countDocuments({
        course: courseId,
        status: 'enrolled'
      }).session(session);

      const maxStudents = course.maxStudents || 20;
      if (!isOver && enrolledCount >= maxStudents) {
        await session.abortTransaction();
        session.endSession();
        return next(errorHandler(400, `Course is full. Maximum capacity is ${maxStudents} students`));
      }

      const [newEnrollment] = await Enrollment.create([{
        student: studentId,
        course: courseId,
        enrolledBy,
        notes,
        ...outcome,
        enrollmentDate: finalEnrollmentDate,
        admissionNumber
      }], { session });
      
      enrollment = newEnrollment;
    }

    if (!course.enrolledStudents || !Array.isArray(course.enrolledStudents)) {
      course.enrolledStudents = [];
    }
    
    const studentExists = course.enrolledStudents.some(id => 
      id && id.toString() === studentId.toString()
    );
    
    if (!studentExists && !isOver) {
      course.enrolledStudents.push(studentId);
      await course.save({ session });
    }

    let studentFee = await StudentFee.findOne({ student: studentId }).session(session);
    
    if (!studentFee) {
      studentFee = await StudentFee.create([{
        student: studentId,
        courses: [{
          course: courseId,
          coursePrice: course.price,
          totalPaid: 0,
          payments: []
        }]
      }], { session });
    } else {
      const courseExistsInFees = studentFee.courses.some(
        c => c.course.toString() === courseId.toString()
      );
      
      if (!courseExistsInFees) {
        studentFee.courses.push({
          course: courseId,
          coursePrice: course.price,
          totalPaid: 0,
          payments: []
        });
        await studentFee.save({ session });
      }
    }

    // Back on the course, or already gone, changes what counts as owed
    if (isReenrollment || status === 'dropped') await StudentFee.syncCourse(studentId, courseId, session);
    if (agreed) await StudentFee.setCourseFee(studentId, courseId, agreed, enrolledBy, session);

    await session.commitTransaction();
    session.endSession();

    const allAdmissionNumbers = await getStudentAdmissionNumbers(studentId);
    const updatedStudentFee = await StudentFee.findOne({ student: studentId })
      .populate('courses.course', 'courseCode name price intakeMonth intakeYear');

    const populatedEnrollment = await Enrollment.findById(enrollment._id)
      .populate({
        path: 'student',
        select: 'admissionNumbers',
        populate: {
          path: 'user',
          select: 'name email'
        }
      })
      .populate('course', 'courseCode name maxStudents instructor instructorName price intakeMonth intakeYear')
      .populate('enrolledBy', 'name email');

    // Entering an old record tells nobody
    if (!isPastRecord(finalEnrollmentDate)) try {
      const studentName = student.user?.name || 'A student';
      const courseName = course.name;
      const courseCode = course.courseCode;
      const coursePrice = updatedStudentFee?.courses
        .find(c => c.course?._id.toString() === courseId.toString())?.coursePrice ?? course.price;

      await NotificationService.createForRole('admin', {
        title: isReenrollment ? '🔄 Student Re-enrolled' : '🎓 New Course Enrollment',
        message: `${studentName} has been ${isReenrollment ? 're-enrolled' : 'enrolled'} in ${courseCode} - ${courseName} (${course.intakeMonth} ${course.intakeYear}). Admission Number: ${admissionNumber}. Course fee: KSh ${coursePrice?.toLocaleString() || '0'}`,
        type: 'course',
        actionUrl: `/courses/${courseId}/enrollments`
      });

      if (course.instructor && course.instructor._id) {
        await NotificationService.createNotification({
          recipientId: course.instructor._id,
          title: '👨‍🎓 New Student Enrolled',
          message: `${studentName} has enrolled in your course: ${courseCode} - ${courseName} (${course.intakeMonth} ${course.intakeYear}). Admission Number: ${admissionNumber}`,
          type: 'course',
          actionUrl: `/courses/${courseId}/enrollments`
        });
      }

      if (student.user && student.user._id) {
        const welcomeMessage = isReenrollment 
          ? `You have been successfully re-enrolled in ${courseCode} - ${courseName} (${course.intakeMonth} ${course.intakeYear}). Your Admission Number is: ${admissionNumber}. Welcome back! Course fee: KSh ${coursePrice?.toLocaleString() || '0'}`
          : `You have been successfully enrolled in ${courseCode} - ${courseName} (${course.intakeMonth} ${course.intakeYear}). Your Admission Number is: ${admissionNumber}. Your journey begins ${course.intakeMonth} ${course.intakeYear}. Course fee: KSh ${coursePrice?.toLocaleString() || '0'}`;

        await NotificationService.createNotification({
          recipientId: student.user._id,
          title: isReenrollment ? '🔄 Welcome Back!' : '🎉 Welcome to the Course!',
          message: welcomeMessage,
          type: 'course',
          actionUrl: `/courses/${courseId}`
        });
      }
    } catch (notificationError) {
      console.error('Failed to send enrollment notifications:', notificationError);
    }

    res.status(201).json({
      success: true,
      data: {
        enrollment: populatedEnrollment,
        admissionNumber,
        isReenrollment,
        course: {
          ...course.toObject(),
          formattedPrice: `KSh ${course.price?.toLocaleString() || '0'}`
        },
        studentAdmissionNumbers: allAdmissionNumbers,
        feeSummary: updatedStudentFee ? {
          totalFees: updatedStudentFee.totalFees,
          totalPaid: updatedStudentFee.totalPaid,
          totalBalance: updatedStudentFee.totalBalance,
          overallPercentage: updatedStudentFee.overallPercentage,
          courseBreakdown: updatedStudentFee.courseBreakdown
        } : null
      },
      message: isReenrollment ? 'Student re-enrolled successfully' : 'Student enrolled successfully'
    });

  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    session.endSession();
    
    console.error('Enrollment error:', error);
    
    if (error.code === 11000) {
      return next(errorHandler(400, 'Student is already enrolled in this course'));
    }
    
    next(errorHandler(400, error.message || 'Failed to enroll student'));
  }
};

// @desc    Give a student a different fee for a course, or the normal one back
// @route   PUT /api/enrollments/fee
// @access  Admin. agreedFee: null puts the normal fee back.
export const updateStudentCourseFee = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const { studentId, courseId, agreedFee } = req.body;
    if (!mongoose.isValidObjectId(studentId) || !mongoose.isValidObjectId(courseId)) {
      return next(errorHandler(400, 'Choose the student and the course'));
    }
    if (agreedFee === undefined) return next(errorHandler(400, 'Enter the fee this student pays'));

    const agreed = agreedFee === null ? null : readAgreedFee(req.body);
    if (agreed?.error) return next(errorHandler(400, agreed.error));

    let entry;
    await session.withTransaction(async () => {
      entry = await StudentFee.setCourseFee(studentId, courseId, agreed, req.user._id, session);
    });
    if (!entry) return next(errorHandler(404, 'This student is not on this course'));

    res.json({
      success: true,
      data: {
        price: entry.coursePrice,
        normalPrice: entry.normalPrice,
        feeReason: entry.feeReason,
        paid: entry.totalPaid,
        balance: entry.remainingBalance,
        unpaidOnLeaving: entry.unpaidOnLeaving,
        status: entry.status
      },
      message: 'Fee updated'
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  } finally {
    session.endSession();
  }
};

// @desc    Remove student from course
// @route   DELETE /api/enrollments
export const removeStudent = async (req, res, next) => {
  const session = await mongoose.startSession();
  
  try {
    session.startTransaction();
    const { studentId, courseId } = req.body;

    if (!studentId || !courseId) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, 'Student ID and Course ID are required'));
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
      status: 'enrolled'
    })
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' }
      })
      .populate({
        path: 'course',
        populate: { path: 'instructor', select: 'name email' }
      })
      .session(session);

    if (!enrollment) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(404, 'Enrollment not found or student not enrolled'));
    }

    const studentName = enrollment.student?.user?.name || 'A student';
    const courseName = enrollment.course?.name;
    const courseCode = enrollment.course?.courseCode;
    const instructorId = enrollment.course?.instructor?._id;
    const studentUserId = enrollment.student?.user?._id;
    const admissionNumber = enrollment.admissionNumber;

    enrollment.status = 'dropped';
    enrollment.droppedDate = new Date();
    enrollment.leftReason = 'discontinued';
    await enrollment.save({ session });
    await StudentFee.syncCourse(studentId, courseId, session);

    const course = await Course.findById(courseId).session(session);
    if (course) {
      if (!course.enrolledStudents || !Array.isArray(course.enrolledStudents)) {
        course.enrolledStudents = [];
      }
      
      course.enrolledStudents = course.enrolledStudents.filter(id => 
        id && id.toString() !== studentId.toString()
      );
      
      await course.save({ session });
    }

    await session.commitTransaction();
    session.endSession();

    try {
      await NotificationService.createForRole('admin', {
        title: '📉 Student Dropped Course',
        message: `${studentName} (Admission Number: ${admissionNumber}) has been removed from ${courseCode} - ${courseName} by ${req.user.name || 'a staff member'}.`,
        type: 'course',
        actionUrl: `/courses/${courseId}/enrollments`
      });

      if (instructorId) {
        await NotificationService.createNotification({
          recipientId: instructorId,
          title: '📉 Student Dropped',
          message: `${studentName} (Admission Number: ${admissionNumber}) has been removed from your course: ${courseCode} - ${courseName}.`,
          type: 'course',
          actionUrl: `/courses/${courseId}/enrollments`
        });
      }

      if (studentUserId) {
        await NotificationService.createNotification({
          recipientId: studentUserId,
          title: '❌ Course Removal',
          message: `You have been removed from ${courseCode} - ${courseName} (Admission Number: ${admissionNumber}). If you believe this is an error, please contact the administration.`,
          type: 'course',
          actionUrl: `/courses`
        });
      }
    } catch (notificationError) {
      console.error('Failed to send removal notifications:', notificationError);
    }

    const populatedEnrollment = await Enrollment.findById(enrollment._id)
      .populate({
        path: 'student',
        select: 'admissionNumbers',
        populate: {
          path: 'user',
          select: 'name email'
        }
      })
      .populate('course', 'courseCode name');

    res.json({
      success: true,
      data: populatedEnrollment,
      message: 'Student removed from course successfully'
    });

  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    session.endSession();
    console.error('Remove student error:', error);
    next(errorHandler(400, error.message || 'Failed to remove student'));
  }
};

// @desc    Mark course as completed for a student
// @route   PUT /api/enrollments/:id/complete
export const completeCourse = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { id } = req.params;
    const { completionNotes, grade } = req.body;
    const completedBy = req.user._id;

    const enrollment = await Enrollment.findById(id)
      .populate('student', 'user')
      .populate('course', 'courseCode name')
      .session(session);

    if (!enrollment) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(404, 'Enrollment not found'));
    }

    if (enrollment.status === 'completed') {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, 'Course already marked as completed'));
    }

    enrollment.status = 'completed';
    enrollment.completedDate = new Date();
    enrollment.completedBy = completedBy;
    enrollment.completionNotes = completionNotes || '';
    if (grade) enrollment.grade = grade;

    await enrollment.save({ session });

    const student = await Student.findById(enrollment.student._id).session(session);
    const allEnrollments = await Enrollment.find({ 
      student: student._id,
      status: { $in: ['enrolled', 'completed'] }
    }).session(session);
    
    const allCompleted = allEnrollments.every(e => e.status === 'completed');
    
    if (allCompleted && student.status !== 'graduated') {
      student.status = 'graduated';
      student.studentCategory = 'graduated';
      student.graduationDate = new Date();
      await student.save({ session });
    }

    await session.commitTransaction();
    session.endSession();

    try {
      const studentName = enrollment.student?.user?.name || 'Student';
      const courseName = enrollment.course?.name;

      await NotificationService.createNotification({
        recipientId: enrollment.student.user._id,
        title: '🎉 Course Completed!',
        message: `Congratulations! You have successfully completed ${courseName}. ${allCompleted ? 'You have now completed all your courses and graduated! 🎓' : 'Keep up the great work!'}`,
        type: 'course',
        actionUrl: `/courses/${enrollment.course._id}`
      });

      await NotificationService.createForRole('admin', {
        title: '📚 Course Completed',
        message: `${studentName} has completed ${courseName}. ${allCompleted ? 'This student has now graduated! 🎓' : ''}`,
        type: 'course',
        actionUrl: `/enrollments/${enrollment._id}`
      });
    } catch (notificationError) {
      console.error('Failed to send completion notifications:', notificationError);
    }

    res.json({
      success: true,
      data: enrollment,
      message: allCompleted ? 'Course completed! Student has now graduated!' : 'Course marked as completed successfully'
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    console.error('Complete course error:', error);
    next(errorHandler(500, error.message));
  }
};

// @desc    Update enrollment status
// @route   PUT /api/enrollments/:id
export const updateEnrollmentStatus = async (req, res, next) => {
  const session = await mongoose.startSession();
  
  try {
    session.startTransaction();
    const { id } = req.params;
    const { status, grade, notes, leftReason, endDate } = req.body;

    if (!id) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, 'Enrollment ID is required'));
    }

    const enrollment = await Enrollment.findById(id)
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' }
      })
      .populate({
        path: 'course',
        populate: { path: 'instructor', select: 'name email' }
      })
      .session(session);
    
    if (!enrollment) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(404, 'Enrollment not found'));
    }

    const oldStatus = enrollment.status;

    // Leaving a course, or coming back to it, changes what the student owes
    const leavingOrReturning = status === 'dropped' || (status && oldStatus === 'dropped');
    if (leavingOrReturning && req.user.role !== 'admin') {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(403, 'Only an admin can mark a student as having left, or enroll them again'));
    }
    if (status === 'dropped' && leftReason && !LEFT_REASONS.includes(leftReason)) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, 'Choose Terminated or Discontinued'));
    }

    const studentName = enrollment.student?.user?.name || 'A student';
    const courseName = enrollment.course?.name;
    const courseCode = enrollment.course?.courseCode;
    const instructorId = enrollment.course?.instructor?._id;
    const studentUserId = enrollment.student?.user?._id;
    const admissionNumber = enrollment.admissionNumber;
    
    // The day the training ended. Sent again for one already over, it corrects the date
    const isOver = status === 'dropped' || status === 'completed';
    const ended = isOver && (status !== oldStatus || endDate)
      ? readPastDate(endDate, 'The end date', { notBefore: enrollment.enrollmentDate, notBeforeLabel: 'the enrollment date' })
      : {};
    if (ended.error) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, ended.error));
    }

    if (status) enrollment.status = status;
    if (grade !== undefined) enrollment.grade = grade;
    if (notes !== undefined) enrollment.notes = notes;
    
    if (ended.date) {
      enrollment.droppedDate = status === 'dropped' ? ended.date : undefined;
      enrollment.completedDate = status === 'completed' ? ended.date : undefined;
    }

    if (status === 'dropped') {
      enrollment.leftReason = leftReason || enrollment.leftReason || 'discontinued';
    } else if (status) {
      enrollment.leftReason = undefined;
      enrollment.droppedDate = undefined;
      if (status === 'enrolled') enrollment.completedDate = undefined;
    }
    
    await enrollment.save({ session });
    if (leavingOrReturning) {
      await StudentFee.syncCourse(enrollment.student._id, enrollment.course._id, session);
    }

    const course = await Course.findById(enrollment.course._id).session(session);
    
    if (course) {
      if (!course.enrolledStudents || !Array.isArray(course.enrolledStudents)) {
        course.enrolledStudents = [];
      }

      const studentId = enrollment.student._id.toString();
      const studentIdIndex = course.enrolledStudents.findIndex(id => 
        id && id.toString() === studentId
      );
      
      if (status === 'enrolled') {
        if (studentIdIndex === -1) {
          course.enrolledStudents.push(enrollment.student._id);
        }
      } else if (status === 'dropped' || status === 'completed') {
        if (studentIdIndex !== -1) {
          course.enrolledStudents.splice(studentIdIndex, 1);
        }
      }
      
      await course.save({ session });
    }

    await session.commitTransaction();
    session.endSession();

    try {
      if (status && status !== oldStatus && !isPastRecord(ended.date)) {
        const statusMessages = {
          completed: {
            title: '✅ Course Completed',
            action: 'has completed',
            studentMessage: `Congratulations! You have successfully completed ${courseCode} - ${courseName} (Admission Number: ${admissionNumber}). Well done! 🎉`
          },
          dropped: {
            title: `📉 Training ${FEE_STATUS_LABELS[enrollment.leftReason] || 'Discontinued'}`,
            action: enrollment.leftReason === 'terminated' ? 'has been terminated from' : 'has discontinued',
            studentMessage: `Your training has been marked as ${enrollment.leftReason || 'discontinued'}: ${courseCode} - ${courseName} (Admission Number: ${admissionNumber}).`
          },
          enrolled: {
            title: '🔄 Student Re-enrolled',
            action: 'has been re-enrolled in',
            studentMessage: `You have been re-enrolled in ${courseCode} - ${courseName} (Admission Number: ${admissionNumber}).`
          }
        };

        const config = statusMessages[status];
        
        if (config) {
          await NotificationService.createForRole('admin', {
            title: config.title,
            message: `${studentName} (${admissionNumber}) ${config.action} ${courseCode} - ${courseName}.`,
            type: 'course',
            actionUrl: `/courses/${enrollment.course._id}/enrollments`
          });

          if (instructorId) {
            await NotificationService.createNotification({
              recipientId: instructorId,
              title: config.title,
              message: `${studentName} (${admissionNumber}) ${config.action} your course: ${courseCode} - ${courseName}.`,
              type: 'course',
              actionUrl: `/courses/${enrollment.course._id}/enrollments`
            });
          }

          if (studentUserId) {
            await NotificationService.createNotification({
              recipientId: studentUserId,
              title: status === 'completed' ? '🎉 Course Completed!' : 'Course Status Updated',
              message: config.studentMessage,
              type: 'course',
              actionUrl: `/courses/${enrollment.course._id}`
            });
          }
        }

        if (status === 'completed' && grade && studentUserId) {
          await NotificationService.createNotification({
            recipientId: studentUserId,
            title: '📊 Grade Posted',
            message: `Your grade for ${courseCode} - ${courseName} (Admission Number: ${admissionNumber}) is: ${grade}.`,
            type: 'course',
            actionUrl: `/courses/${enrollment.course._id}`
          });
        }
      }
    } catch (notificationError) {
      console.error('Failed to send status update notifications:', notificationError);
    }

    const populatedEnrollment = await Enrollment.findById(enrollment._id)
      .populate({
        path: 'student',
        select: 'admissionNumbers',
        populate: {
          path: 'user',
          select: 'name email'
        }
      })
      .populate('course', 'courseCode name')
      .populate('enrolledBy', 'name email');

    res.json({
      success: true,
      data: populatedEnrollment,
      message: 'Enrollment updated successfully'
    });

  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    session.endSession();
    console.error('Update enrollment error:', error);
    
    if (error.message && error.message.includes('length')) {
      return next(errorHandler(400, 'Course data issue detected. Please refresh the page.'));
    }
    
    next(errorHandler(400, error.message || 'Failed to update enrollment'));
  }
};

// @desc    Bulk enroll students
// @route   POST /api/enrollments/bulk
export const bulkEnrollStudents = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { courseId, studentIds, notes, enrollmentDate } = req.body;
    const enrolledBy = req.user._id;

    if (!courseId || !studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, 'Course ID and student IDs array are required'));
    }

    const course = await Course.findById(courseId)
      .populate('instructor', 'name email')
      .session(session);
      
    if (!course) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(404, 'Course not found'));
    }

    if (course.status !== 'active') {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, 'Cannot enroll in inactive course'));
    }

    const currentEnrollments = await Enrollment.countDocuments({
      course: courseId,
      status: 'enrolled'
    }).session(session);

    const maxStudents = course.maxStudents || 20;
    const availableSpots = maxStudents - currentEnrollments;
    
    if (studentIds.length > availableSpots) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, `Only ${availableSpots} spots available. Cannot enroll ${studentIds.length} students`));
    }

    if (!course.enrolledStudents || !Array.isArray(course.enrolledStudents)) {
      course.enrolledStudents = [];
    }

    const enrollments = [];
    const errors = [];
    const successfulStudents = [];
    const finalEnrollmentDate = enrollmentDate ? new Date(enrollmentDate) : new Date();
    if (isNaN(finalEnrollmentDate)) {
      await session.abortTransaction();
      session.endSession();
      return next(errorHandler(400, 'Enrollment date is not a valid date'));
    }

    for (const studentId of studentIds) {
      try {
        const student = await Student.findById(studentId)
          .populate('user', 'name email')
          .session(session);
          
        if (!student) {
          errors.push(`Student ${studentId} not found`);
          continue;
        }

        const existingEnrollment = await Enrollment.findOne({
          student: studentId,
          course: courseId,
          status: { $in: ['enrolled', 'completed'] }
        }).session(session);

        if (existingEnrollment) {
          errors.push(`Student ${student.user?.name || studentId} is already enrolled`);
          continue;
        }

        const admissionNumber = await generateAdmissionNumber(courseId, finalEnrollmentDate, session);

        const [enrollment] = await Enrollment.create([{
          student: studentId,
          course: courseId,
          enrolledBy,
          notes,
          status: 'enrolled',
          enrollmentDate: finalEnrollmentDate,
          admissionNumber
        }], { session });

        if (!course.enrolledStudents.some(id => id && id.toString() === studentId.toString())) {
          course.enrolledStudents.push(studentId);
        }

        let studentFee = await StudentFee.findOne({ student: studentId }).session(session);
        
        if (!studentFee) {
          await StudentFee.create([{
            student: studentId,
            courses: [{
              course: courseId,
              coursePrice: course.price,
              totalPaid: 0,
              payments: []
            }]
          }], { session });
        } else {
          const courseExistsInFees = studentFee.courses.some(
            c => c.course.toString() === courseId.toString()
          );
          
          if (!courseExistsInFees) {
            studentFee.courses.push({
              course: courseId,
              coursePrice: course.price,
              totalPaid: 0,
              payments: []
            });
            await studentFee.save({ session });
          }
        }

        enrollments.push(enrollment);
        successfulStudents.push({
          id: studentId,
          name: student.user?.name || 'Unknown',
          email: student.user?.email,
          admissionNumber
        });

      } catch (error) {
        errors.push(`Failed to enroll student ${studentId}: ${error.message}`);
      }
    }

    if (enrollments.length > 0) {
      await course.save({ session });
    }

    await session.commitTransaction();
    session.endSession();

    try {
      if (enrollments.length > 0) {
        const courseName = course.name;
        const courseCode = course.courseCode;

        await NotificationService.createForRole('admin', {
          title: '📚 Bulk Enrollment Completed',
          message: `${enrollments.length} students have been enrolled in ${courseCode} - ${courseName} (${course.intakeMonth} ${course.intakeYear}) by ${req.user.name || 'a staff member'}.`,
          type: 'course',
          actionUrl: `/courses/${courseId}/enrollments`
        });

        if (course.instructor && course.instructor._id) {
          await NotificationService.createNotification({
            recipientId: course.instructor._id,
            title: '👥 Multiple Students Enrolled',
            message: `${enrollments.length} new students have been enrolled in your course: ${courseCode} - ${courseName} (${course.intakeMonth} ${course.intakeYear}).`,
            type: 'course',
            actionUrl: `/courses/${courseId}/enrollments`
          });
        }

        for (const student of successfulStudents) {
          const studentUser = await User.findOne({ email: student.email });
          if (studentUser) {
            await NotificationService.createNotification({
              recipientId: studentUser._id,
              title: '🎉 Welcome to the Course!',
              message: `You have been enrolled in ${courseCode} - ${courseName} (${course.intakeMonth} ${course.intakeYear}). Your Admission Number is: ${student.admissionNumber}. Your journey begins ${course.intakeMonth} ${course.intakeYear}.`,
              type: 'course',
              actionUrl: `/courses/${courseId}`
            });
          }
        }
      }
    } catch (notificationError) {
      console.error('Failed to send bulk enrollment notifications:', notificationError);
    }

    const populatedEnrollments = await Enrollment.find({ _id: { $in: enrollments.map(e => e._id) } })
      .populate({
        path: 'student',
        select: 'admissionNumbers',
        populate: {
          path: 'user',
          select: 'name email'
        }
      })
      .populate('course', 'courseCode name intakeMonth intakeYear');

    res.status(201).json({
      success: true,
      data: {
        enrollments: populatedEnrollments,
        errors,
        summary: {
          attempted: studentIds.length,
          successful: enrollments.length,
          failed: errors.length
        },
        successfulStudents: successfulStudents.map(s => ({
          name: s.name,
          email: s.email,
          admissionNumber: s.admissionNumber
        }))
      },
      message: `Successfully enrolled ${enrollments.length} students`
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    console.error('Bulk enrollment error:', error);
    next(errorHandler(400, error.message));
  }
};

// @desc    Get enrollments for a course
// @route   GET /api/enrollments/course/:id
export const getCourseEnrollments = async (req, res, next) => {
  try {
    const { id: courseId } = req.params;
    const { status = 'enrolled' } = req.query;

    const course = await Course.findById(courseId);
    if (!course) {
      return next(errorHandler(404, 'Course not found'));
    }

    const statusQuery = status === 'all' ? { $in: ['enrolled', 'completed', 'dropped'] } : status;
    
    const enrollments = await Enrollment.find({ 
      course: courseId, 
      status: statusQuery
    })
      .populate({
        path: 'student',
        select: 'admissionNumbers',
        populate: {
          path: 'user',
          select: 'name email'
        }
      })
      .populate('enrolledBy', 'name email')
      .sort({ enrollmentDate: -1 });

    const stats = await getCourseEnrollmentStats(courseId);

    // Staff also see each student's fee, including what those who were
    // terminated or discontinued still owed at that point
    const feeRows = ['admin', 'instructor'].includes(req.user.role)
      ? await getCourseFeeRows(course)
      : [];
    const feeByEnrollment = new Map(
      feeRows.map(({ enrollment, price, normalPrice, feeReason, paid, balance, unpaidOnLeaving, status }) => [
        enrollment._id.toString(),
        { price, normalPrice, feeReason, paid, balance, unpaidOnLeaving, status }
      ])
    );

    res.json({
      success: true,
      data: {
        course: {
          id: course._id,
          code: course.courseCode,
          name: course.name,
          maxStudents: course.maxStudents,
          intakeMonth: course.intakeMonth,
          intakeYear: course.intakeYear
        },
        stats,
        enrollments: enrollments.map(e => ({
          ...e.toObject(),
          fee: feeByEnrollment.get(e._id.toString())
        })),
        count: enrollments.length
      }
    });

  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get enrollments for a student
// @route   GET /api/enrollments/student/:id
export const getStudentEnrollments = async (req, res, next) => {
  try {
    const { id: studentId } = req.params;
    const { status = 'all' } = req.query;

    const student = await Student.findById(studentId);
    if (!student) {
      return next(errorHandler(404, 'Student not found'));
    }

    const statusQuery = status === 'all' ? { $in: ['enrolled', 'completed', 'dropped'] } : status;
    
    const enrollments = await Enrollment.find({ 
      student: studentId,
      status: statusQuery
    })
      .populate({
        path: 'course',
        select: 'courseCode name instructor instructorName schedule price duration intakeMonth intakeYear',
        populate: {
          path: 'instructor',
          select: 'name email'
        }
      })
      .populate('enrolledBy', 'name email')
      .sort({ enrollmentDate: -1 });

    const allAdmissionNumbers = await getStudentAdmissionNumbers(studentId);

    res.json({
      success: true,
      data: {
        student: {
          id: student._id,
          name: student.user?.name,
          email: student.user?.email,
          status: student.status,
          studentCategory: student.studentCategory
        },
        admissionNumbers: allAdmissionNumbers,
        enrollments,
        count: enrollments.length,
        hasActiveEnrollments: enrollments.some(e => e.status === 'enrolled'),
        hasCompletedEnrollments: enrollments.some(e => e.status === 'completed')
      }
    });

  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get enrollment statistics
// @route   GET /api/enrollments/stats
export const getEnrollmentStats = async (req, res, next) => {
  try {
    if (!['admin', 'instructor'].includes(req.user.role)) {
      return next(errorHandler(403, 'Not authorized'));
    }

    const stats = await Enrollment.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayEnrollments = await Enrollment.countDocuments({
      enrollmentDate: { $gte: today }
    });

    const activeEnrollments = await Enrollment.countDocuments({
      status: 'enrolled'
    });

    const completedEnrollments = await Enrollment.countDocuments({
      status: 'completed'
    });

    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthEnrollments = await Enrollment.countDocuments({
      enrollmentDate: { $gte: startOfMonth }
    });

    const topCourses = await Enrollment.aggregate([
      { $match: { status: { $in: ['enrolled', 'completed'] } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'courses',
          localField: '_id',
          foreignField: '_id',
          as: 'courseInfo'
        }
      },
      { $unwind: '$courseInfo' },
      {
        $project: {
          courseCode: '$courseInfo.courseCode',
          courseName: '$courseInfo.name',
          intakeMonth: '$courseInfo.intakeMonth',
          intakeYear: '$courseInfo.intakeYear',
          count: 1
        }
      }
    ]);

    // Those who left, by why
    const leftStats = await Enrollment.aggregate([
      { $match: { status: 'dropped' } },
      { $group: { _id: { $ifNull: ['$leftReason', 'discontinued'] }, count: { $sum: 1 } } }
    ]);

    const formattedStats = {
      total: await Enrollment.countDocuments(),
      active: activeEnrollments,
      completed: completedEnrollments,
      today: todayEnrollments,
      thisMonth: monthEnrollments,
      byStatus: stats.reduce((acc, stat) => {
        acc[stat._id] = stat.count;
        return acc;
      }, {}),
      byLeftReason: Object.fromEntries(leftStats.map((stat) => [stat._id, stat.count])),
      topCourses
    };

    res.json({
      success: true,
      data: formattedStats
    });

  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get enrollment count for sidebar (role-based)
// @route   GET /api/enrollments/count/active
export const getActiveEnrollmentCount = async (req, res, next) => {
  try {
    let count = 0;
    
    if (req.user.role === 'student') {
      const student = await Student.findOne({ user: req.user._id });
      if (student) {
        count = await Enrollment.countDocuments({
          student: student._id,
          status: 'enrolled'
        });
      }
    } else if (req.user.role === 'instructor') {
      const courses = await Course.find({ instructor: req.user._id }).select('_id');
      const courseIds = courses.map(c => c._id);
      count = await Enrollment.countDocuments({
        course: { $in: courseIds },
        status: 'enrolled'
      });
    } else if (req.user.role === 'admin') {
      count = await Enrollment.countDocuments({ status: 'enrolled' });
    }

    res.json({
      success: true,
      data: { count }
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Validate an admission number
// @route   GET /api/enrollments/validate-admission-number/:admissionNumber
export const validateAdmissionNumberAPI = async (req, res, next) => {
  try {
    const { admissionNumber } = req.params;
    
    if (!admissionNumber) {
      return next(errorHandler(400, 'Admission number is required'));
    }
    
    const validation = await validateAdmissionNumber(admissionNumber, true);
    
    if (validation.exists && validation.enrollment) {
      const enrollment = validation.enrollment;
      await enrollment.populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' }
      });
      await enrollment.populate('course', 'courseCode name intakeMonth intakeYear');
      
      res.json({
        success: true,
        data: {
          isValid: true,
          exists: true,
          enrollment: {
            admissionNumber: enrollment.admissionNumber,
            studentName: enrollment.student?.user?.name,
            studentEmail: enrollment.student?.user?.email,
            courseCode: enrollment.course?.courseCode,
            courseName: enrollment.course?.name,
            intakeMonth: enrollment.course?.intakeMonth,
            intakeYear: enrollment.course?.intakeYear,
            status: enrollment.status,
            enrollmentDate: enrollment.enrollmentDate
          }
        }
      });
    } else {
      res.json({
        success: true,
        data: {
          isValid: validation.isValid,
          exists: false,
          error: validation.error
        }
      });
    }
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get enrollment by admission number
// @route   GET /api/enrollments/admission-number/:admissionNumber
export const getEnrollmentByAdmissionNumber = async (req, res, next) => {
  try {
    const { admissionNumber } = req.params;
    
    const enrollment = await Enrollment.findOne({ admissionNumber })
      .populate({
        path: 'student',
        populate: { path: 'user', select: 'name email' }
      })
      .populate('course', 'courseCode name price duration intakeMonth intakeYear')
      .populate('enrolledBy', 'name email');
    
    if (!enrollment) {
      return next(errorHandler(404, 'Enrollment not found with this admission number'));
    }
    
    res.json({
      success: true,
      data: enrollment
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};