import mongoose from 'mongoose';
import Course from '../models/course.model.js';
import CourseListing from '../models/courseListing.model.js';
import Student from '../models/student.model.js';
import User from '../models/user.model.js';
import Enrollment from '../models/enrollment.model.js';
import { errorHandler } from '../utils/error.js';
import NotificationService from '../services/notificationService.js';
import { isPastIntake } from '../utils/pastRecords.js';
import { getCourseEnrollmentStats } from '../services/admissionNumberService.js';
import { FEE_STATUS_LABELS, getCourseFee, getLeftReason } from '../utils/feeStatus.js';

// What can be set on an intake. Everything else, including the price, is copied
// from the course list. The details start as a copy and can then be changed.
const DETAIL_FIELDS = [
  'description', 'courseBreakdown', 'requirements', 'notes', 'workshopRequired', 'skillsLabRequired'
];
const INTAKE_FIELDS = [
  'intakeMonth', 'intakeYear', 'instructor', 'schedule', 'maxStudents', 'status', ...DETAIL_FIELDS
];

const pickIntakeFields = (body = {}) => Object.fromEntries(
  INTAKE_FIELDS.filter((field) => body[field] !== undefined).map((field) => [field, body[field]])
);

// A course has either an instructor with an account or a typed name, never both
const pickInstructor = (body = {}) => {
  const instructorName = String(body.instructorName ?? '').trim();
  if (instructorName) return { instructor: undefined, instructorName };
  return body.instructor ? { instructorName: undefined } : {};
};

const copyFromListing = (listing) => ({
  listing: listing._id,
  courseCode: listing.code,
  name: listing.displayName,
  courseType: listing.courseType.name,
  duration: listing.duration,
  certification: listing.certification.name,
  minimumQualification: listing.minimumQualification,
  description: listing.description,
  courseBreakdown: listing.breakdown,
  requirements: listing.requirements,
  notes: listing.additionalInfo,
  workshopRequired: listing.workshopRequired,
  skillsLabRequired: listing.skillsLabRequired,
  price: listing.totalFee,
  terms: [...listing.terms],
  feeLines: listing.feeLines.map((line) => ({ name: line.name, amounts: [...line.amounts] }))
});

const intakeExistsMessage = (name, month, year) =>
  `${name} already has a ${month} ${year} intake`;

const intakeSaveError = (error, course) => {
  if (error.statusCode) return error;
  if (error.name === 'ValidationError') {
    return errorHandler(400, Object.values(error.errors).map((e) => e.message).join(', '));
  }
  // Left over from when each course code could be used only once
  if (error.code === 11000 && error.keyPattern?.courseCode) {
    return errorHandler(409, `The database still allows only one ${course.courseCode} course. Its old course code index needs removing`);
  }
  if (error.code === 11000) {
    return errorHandler(409, intakeExistsMessage(course.name, course.intakeMonth, course.intakeYear));
  }
  return errorHandler(500, error.message);
};

// Totals across every course, not just the page being viewed
const getCourseTotals = async () => {
  // Everyone who has enrolled, including on courses that have finished
  const students = await Enrollment.countDocuments({ status: { $in: ['enrolled', 'completed', 'graduated', 'dropped'] } });
  const [totals] = await Course.aggregate([
    {
      $group: {
        _id: null,
        courses: { $sum: 1 },
        active: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
        enrolled: { $sum: { $size: { $ifNull: ['$enrolledStudents', []] } } },
        capacity: { $sum: { $ifNull: ['$maxStudents', 0] } },
        courseTypes: { $addToSet: '$courseType' }
      }
    }
  ]);
  if (!totals) return { courses: 0, active: 0, students: 0, enrolled: 0, capacity: 0, courseTypes: [] };
  const { _id, ...rest } = totals;
  return { ...rest, students, courseTypes: rest.courseTypes.sort() };
};

// What each course's students are expected to pay in total, by course id.
// Counts what each one agreed to pay. Someone who left counts only for what they paid.
const getExpectedRevenue = async (courses) => {
  const enrollments = (await Enrollment.find({
    course: { $in: courses.map(c => c._id) },
    status: { $in: ['enrolled', 'completed', 'dropped'] }
  }).select('student course status leftReason').populate('student', '_id').lean()).filter(e => e.student);

  const feeRecords = await mongoose.model('StudentFee')
    .find({ student: { $in: enrollments.map(e => e.student._id) } })
    .select('student courses.course courses.coursePrice courses.totalPaid')
    .lean();
  const fees = new Map(feeRecords.flatMap(record =>
    record.courses.map(c => [`${record.student}-${c.course}`, c])
  ));

  const expected = new Map(courses.map(c => [c._id.toString(), 0]));
  const prices = new Map(courses.map(c => [c._id.toString(), c.price || 0]));
  for (const enrollment of enrollments) {
    const courseId = enrollment.course.toString();
    const entry = fees.get(`${enrollment.student._id}-${courseId}`);
    const price = entry?.coursePrice ?? prices.get(courseId);
    const { unpaidOnLeaving } = getCourseFee({
      price, paid: entry?.totalPaid || 0, left: getLeftReason(enrollment)
    });
    expected.set(courseId, expected.get(courseId) + price - unpaidOnLeaving);
  }
  return expected;
};

// @desc    Get all courses with pagination and filters
// @route   GET /api/courses
export const getCourses = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search = '',
      courseType = '',
      intakeMonth = '',
      status = '',
      instructor = ''
    } = req.query;
    
    const skip = (page - 1) * limit;
    const query = {};
    
    if (search) {
      query.$or = [
        { courseCode: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (courseType) query.courseType = courseType;
    if (intakeMonth) query.intakeMonth = intakeMonth;
    if (status) query.status = status;
    // The sidebar asks for "my courses" with instructor=true
    if (instructor) query.instructor = instructor === 'true' ? req.user._id : instructor;

    const courses = await Course.find(query)
      .populate('instructor', 'name email role')
      .populate({
        path: 'enrolledStudents',
        select: 'admissionNumbers user',
        populate: {
          path: 'user',
          select: 'name email'
        }
      })
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    // Money is for staff only
    const expectedRevenue = ['admin', 'instructor'].includes(req.user.role)
      ? await getExpectedRevenue(courses)
      : null;

    // Get enrollment stats for each course
    const coursesWithStats = await Promise.all(
      courses.map(async (course) => {
        const stats = await getCourseEnrollmentStats(course._id);
        return {
          ...course.toObject(),
          enrollmentStats: stats,
          expectedRevenue: expectedRevenue?.get(course._id.toString())
        };
      })
    );

    const [total, totals] = await Promise.all([
      Course.countDocuments(query),
      getCourseTotals()
    ]);

    res.json({
      success: true,
      count: courses.length,
      data: coursesWithStats,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        results: total,
        limit: parseInt(limit)
      },
      totals
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get single course
// @route   GET /api/courses/:id
export const getCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('instructor', 'name email role')
      .populate({
        path: 'enrolledStudents',
        select: 'admissionNumbers user',
        populate: {
          path: 'user',
          select: 'name email'
        }
      });

    if (!course) {
      return next(errorHandler(404, 'Course not found'));
    }

    // Get detailed enrollment stats
    const stats = await getCourseEnrollmentStats(course._id);

    res.json({
      success: true,
      data: {
        ...course.toObject(),
        enrollmentStats: stats
      }
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Open a new intake of a course from the course list
// @route   POST /api/courses   { listing, intakeMonth, intakeYear, instructor, schedule, maxStudents, status }
export const createCourse = async (req, res, next) => {
  let course;
  try {
    const { listing: listingId } = req.body || {};
    const listing = mongoose.isValidObjectId(listingId)
      ? await CourseListing.findById(listingId).populate('courseType certification', 'name')
      : null;

    if (!listing) {
      return next(errorHandler(400, 'Choose a course from the course list'));
    }
    if (!listing.isActive) {
      return next(errorHandler(400, `${listing.displayName} is hidden in the course list`));
    }
    // Enrolling cannot ask for an agreed price yet, so students would be charged nothing
    if (listing.priceMode === 'agreed') {
      return next(errorHandler(400, `${listing.displayName} has no fixed price, so it cannot be opened yet`));
    }

    course = new Course({ ...copyFromListing(listing), ...pickIntakeFields(req.body), ...pickInstructor(req.body) });
    await course.validate();

    const { intakeMonth, intakeYear } = course;
    if (await Course.exists({ listing: listing._id, intakeMonth, intakeYear })) {
      return next(errorHandler(409, intakeExistsMessage(course.name, intakeMonth, intakeYear)));
    }
    await course.save();

    const populatedCourse = await Course.findById(course._id)
      .populate('instructor', 'name email role');

    // Send notifications, unless an old intake is being entered
    if (!isPastIntake(course)) try {
      await NotificationService.createForRole('admin', {
        title: '📚 New Course Created',
        message: `Course "${populatedCourse.name}" (${populatedCourse.courseCode}) has been created by ${req.user.name || 'an instructor'}.`,
        type: 'course',
        actionUrl: `/courses/${populatedCourse._id}`
      });

      if (course.instructor) await NotificationService.createNotification({
        recipientId: course.instructor,
        title: '📝 New Course Assignment',
        message: `You have been assigned as instructor for "${populatedCourse.name}" (${populatedCourse.courseCode}). The course starts in ${populatedCourse.intakeMonth} ${populatedCourse.intakeYear}.`,
        type: 'course',
        actionUrl: `/courses/${populatedCourse._id}`
      });
    } catch (notificationError) {
      console.error('Failed to send notifications:', notificationError);
    }

    res.status(201).json({
      success: true,
      data: populatedCourse,
      message: 'Course created successfully'
    });
  } catch (error) {
    next(intakeSaveError(error, course));
  }
};

// @desc    Update course
// @route   PUT /api/courses/:id
export const updateCourse = async (req, res, next) => {
  let course;
  try {
    const existingCourse = await Course.findById(req.params.id);
    if (!existingCourse) {
      return next(errorHandler(404, 'Course not found'));
    }

    const isOwner = existingCourse.instructor?.toString() === req.user._id.toString();
    if (req.user.role !== 'admin' && !isOwner) {
      return next(errorHandler(403, 'You can only update your own courses'));
    }

    let instructorChanged = false;
    let oldInstructor = null;
    let newInstructor = null;

    // If updating instructor, validate and track change
    const instructorFields = pickInstructor(req.body);
    if (instructorFields.instructorName) {
      oldInstructor = existingCourse.instructor;
      instructorChanged = Boolean(oldInstructor) || instructorFields.instructorName !== existingCourse.instructorName;
    } else if (req.body.instructor && req.body.instructor !== existingCourse.instructor?.toString()) {
      const newInstructorData = await User.findById(req.body.instructor);
      if (!newInstructorData || !['admin', 'instructor'].includes(newInstructorData.role)) {
        return next(errorHandler(400, 'Selected instructor is not valid'));
      }
      oldInstructor = existingCourse.instructor;
      newInstructor = req.body.instructor;
      instructorChanged = true;
    }

    course = await Course.findById(req.params.id);
    course.set({ ...pickIntakeFields(req.body), ...instructorFields });
    if (course.maxStudents < course.enrolledStudents.length) {
      return next(errorHandler(400, `${course.enrolledStudents.length} students are already enrolled, so the maximum cannot be lower than that`));
    }
    await course.save();

    const updatedCourse = await Course.findById(course._id)
      .populate('instructor', 'name email role')
      .populate({
        path: 'enrolledStudents',
        select: 'admissionNumbers user',
        populate: {
          path: 'user',
          select: 'name email'
        }
      });

    // Send notifications, unless it is an old intake that has finished
    if (!(course.status === 'completed' && isPastIntake(course))) try {
      const changes = [];
      if (course.intakeDisplay !== existingCourse.intakeDisplay) changes.push('intake');
      if (instructorChanged) changes.push('instructor');
      if (course.maxStudents !== existingCourse.maxStudents) changes.push('maximum students');
      if (course.status !== existingCourse.status) changes.push('status');
      if (JSON.stringify(course.schedule) !== JSON.stringify(existingCourse.schedule)) changes.push('schedule');
      if (DETAIL_FIELDS.some((field) => course[field] !== existingCourse[field])) changes.push('details');
      
      await NotificationService.createForRole('admin', {
        title: '📝 Course Updated',
        message: `Course "${updatedCourse.name}" (${updatedCourse.courseCode}) was updated by ${req.user.name || 'a user'}. Changes: ${changes.join(', ') || 'general information'}.`,
        type: 'course',
        actionUrl: `/courses/${updatedCourse._id}`
      });

      if (instructorChanged && oldInstructor) {
        await NotificationService.createNotification({
          recipientId: oldInstructor,
          title: '🔄 Course Reassignment',
          message: `You have been removed as instructor for "${updatedCourse.name}" (${updatedCourse.courseCode}).`,
          type: 'course',
          actionUrl: `/courses/${updatedCourse._id}`
        });
      }

      if (instructorChanged && newInstructor) {
        await NotificationService.createNotification({
          recipientId: newInstructor,
          title: '📝 New Course Assignment',
          message: `You have been assigned as instructor for "${updatedCourse.name}" (${updatedCourse.courseCode}).`,
          type: 'course',
          actionUrl: `/courses/${updatedCourse._id}`
        });
      }

      // Notify all enrolled students about important changes
      if (changes.includes('status') && updatedCourse.status === 'cancelled') {
        const enrollments = await Enrollment.find({ 
          course: updatedCourse._id, 
          status: 'enrolled' 
        }).populate('student');
        
        for (const enrollment of enrollments) {
          const studentUser = await User.findById(enrollment.student.user);
          if (studentUser) {
            await NotificationService.createNotification({
              recipientId: studentUser._id,
              title: '⚠️ Course Cancelled',
              message: `The course "${updatedCourse.name}" (${updatedCourse.courseCode}) has been cancelled. Please contact administration for assistance.`,
              type: 'course',
              actionUrl: `/courses`
            });
          }
        }
      }
    } catch (notificationError) {
      console.error('Failed to send update notifications:', notificationError);
    }

    res.json({
      success: true,
      data: updatedCourse,
      message: 'Course updated successfully'
    });
  } catch (error) {
    next(intakeSaveError(error, course));
  }
};

// @desc    Delete course
// @route   DELETE /api/courses/:id
export const deleteCourse = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return next(errorHandler(403, 'Only admin can delete courses'));
    }

    const course = await Course.findById(req.params.id)
      .populate('instructor', 'name email');

    if (!course) {
      return next(errorHandler(404, 'Course not found'));
    }

    if (course.enrolledStudents && course.enrolledStudents.length > 0) {
      return next(errorHandler(400, 'Cannot delete course with enrolled students. Please remove all students first.'));
    }

    const courseName = course.name;
    const courseCode = course.courseCode;
    const instructorId = course.instructor?._id;

    await course.deleteOne();

    try {
      await NotificationService.createForRole('admin', {
        title: '🗑️ Course Deleted',
        message: `Course "${courseName}" (${courseCode}) was permanently deleted by ${req.user.name || 'an admin'}.`,
        type: 'course',
        actionUrl: '/courses'
      });

      if (instructorId) {
        await NotificationService.createNotification({
          recipientId: instructorId,
          title: '❌ Course Cancelled',
          message: `The course "${courseName}" (${courseCode}) that you were instructing has been cancelled and removed from the system.`,
          type: 'course',
          actionUrl: '/courses'
        });
      }
    } catch (notificationError) {
      console.error('Failed to send deletion notifications:', notificationError);
    }

    res.json({
      success: true,
      message: 'Course deleted successfully'
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Enroll student in course
// @route   POST /api/courses/:id/enroll
export const enrollStudent = async (req, res, next) => {
  try {
    if (!['admin', 'instructor', 'receptionist'].includes(req.user.role)) {
      return next(errorHandler(403, 'Not authorized to enroll students'));
    }

    const { studentId } = req.body;
    
    if (!studentId) {
      return next(errorHandler(400, 'Student ID is required'));
    }

    const course = await Course.findById(req.params.id);

    if (!course) {
      return next(errorHandler(404, 'Course not found'));
    }

    if (course.status !== 'active') {
      return next(errorHandler(400, 'Cannot enroll in inactive course'));
    }

    await course.enrollStudent(studentId);

    const updatedCourse = await Course.findById(req.params.id)
      .populate('instructor', 'name email role')
      .populate({
        path: 'enrolledStudents',
        select: 'admissionNumbers',
        populate: {
          path: 'user',
          select: 'name email'
        }
      });

    res.json({
      success: true,
      data: updatedCourse,
      message: 'Student enrolled successfully'
    });
  } catch (error) {
    next(errorHandler(400, error.message));
  }
};

// @desc    Remove student from course
// @route   DELETE /api/courses/:id/enroll
export const removeStudent = async (req, res, next) => {
  try {
    if (!['admin', 'instructor', 'receptionist'].includes(req.user.role)) {
      return next(errorHandler(403, 'Not authorized to remove students'));
    }

    const { studentId } = req.body;
    
    if (!studentId) {
      return next(errorHandler(400, 'Student ID is required'));
    }

    const course = await Course.findById(req.params.id);

    if (!course) {
      return next(errorHandler(404, 'Course not found'));
    }

    await course.removeStudent(studentId);

    const updatedCourse = await Course.findById(req.params.id)
      .populate('instructor', 'name email role')
      .populate({
        path: 'enrolledStudents',
        select: 'admissionNumbers',
        populate: {
          path: 'user',
          select: 'name email'
        }
      });

    res.json({
      success: true,
      data: updatedCourse,
      message: 'Student removed from course successfully'
    });
  } catch (error) {
    next(errorHandler(400, error.message));
  }
};

// @desc    Get enrolled students for a course
// @route   GET /api/courses/:id/students
export const getEnrolledStudents = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate({
        path: 'enrolledStudents',
        select: 'admissionNumbers phone dateOfBirth gender address emergencyContact',
        populate: {
          path: 'user',
          select: 'name email'
        }
      })
      .select('enrolledStudents courseCode name');

    if (!course) {
      return next(errorHandler(404, 'Course not found'));
    }

    // Get admission numbers for each enrolled student
    const studentsWithAdmissionNumbers = await Promise.all(
      course.enrolledStudents.map(async (student) => {
        const enrollment = await Enrollment.findOne({
          student: student._id,
          course: course._id,
          status: 'enrolled'
        }).select('admissionNumber enrollmentDate');
        
        return {
          ...student.toObject(),
          admissionNumber: enrollment?.admissionNumber || null,
          enrollmentDate: enrollment?.enrollmentDate || null
        };
      })
    );

    res.json({
      success: true,
      data: studentsWithAdmissionNumbers,
      courseCode: course.courseCode,
      courseName: course.name
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get available instructors for course creation
// @route   GET /api/courses/instructors/available
export const getAvailableInstructors = async (req, res, next) => {
  try {
    if (!['admin', 'instructor'].includes(req.user.role)) {
      return next(errorHandler(403, 'Not authorized'));
    }

    const instructors = await User.find({
      role: { $in: ['instructor', 'admin'] },
      isActive: true
    }).select('_id name email role');

    res.json({
      success: true,
      data: instructors
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get course statistics
// @route   GET /api/courses/stats/overview
export const getCourseStats = async (req, res, next) => {
  try {
    if (!['admin', 'instructor'].includes(req.user.role)) {
      return next(errorHandler(403, 'Not authorized'));
    }

    const totals = await getCourseTotals();

    const byCourseType = await Course.aggregate([
      { $group: { _id: '$courseType', count: { $sum: 1 } } }
    ]);

    const byStatus = await Course.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const utilizationRate = totals.capacity > 0 ? (totals.enrolled / totals.capacity) * 100 : 0;

    res.json({
      success: true,
      data: {
        totalCourses: totals.courses,
        activeCourses: totals.active,
        totalEnrolled: totals.enrolled,
        totalCapacity: totals.capacity,
        totalUtilized: totals.enrolled,
        utilizationRate: Math.round(utilizationRate),
        byCourseType,
        byStatus
      }
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Every intake's course, month and year, to choose from in a list
// @route   GET /api/courses/intakes
export const getIntakes = async (req, res, next) => {
  try {
    const intakes = await Course.find().select('listing courseCode name intakeMonth intakeYear').lean();
    res.json({ success: true, data: intakes });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get course count for sidebar
// @route   GET /api/courses/count
export const getCourseCount = async (req, res, next) => {
  try {
    let count = 0;
    
    // Role-based access
    if (['admin', 'instructor'].includes(req.user.role)) {
      // Admins and instructors see all courses
      count = await Course.countDocuments();
    } else if (req.user.role === 'receptionist') {
      // Receptionists see only active courses (for enrollment)
      count = await Course.countDocuments({ status: 'active' });
    } else if (req.user.role === 'student') {
      // Students see count of courses they're enrolled in
      const student = await Student.findOne({ user: req.user._id });
      if (student) {
        count = await Enrollment.countDocuments({ 
          student: student._id, 
          status: 'enrolled' 
        });
      }
    } else {
      // Parents and other roles
      count = await Course.countDocuments({ status: 'active' });
    }

    res.json({
      success: true,
      data: { count }
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// Everyone who has been on the course, including those who finished or left,
// with their fee status
export const getCourseFeeRows = async (course) => {
  const enrollments = await Enrollment.find({
    course: course._id,
    status: { $in: ['enrolled', 'completed', 'dropped'] }
  }).populate({
    path: 'student',
    populate: { path: 'user', select: 'name email' }
  });
  const current = enrollments.filter(e => e.student);

  const feeRecords = await mongoose.model('StudentFee').find({
    student: { $in: current.map(e => e.student._id) }
  });
  const feesByStudent = new Map(feeRecords.map(f => [f.student.toString(), f]));

  return current.map(enrollment => {
    const entry = feesByStudent
      .get(enrollment.student._id.toString())
      ?.courses.find(c => c.course.toString() === course._id.toString());
    const price = entry?.coursePrice ?? course.price;
    const paid = entry?.totalPaid || 0;

    return {
      enrollment,
      student: enrollment.student,
      price,
      normalPrice: entry?.normalPrice,
      feeReason: entry?.feeReason,
      paid,
      ...getCourseFee({ price, paid, left: getLeftReason(enrollment) })
    };
  });
};

// @desc    Get course payment summary
// @route   GET /api/courses/:courseId/payments/summary
export const getCoursePaymentSummary = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    
    if (!['admin', 'instructor'].includes(req.user.role)) {
      return next(errorHandler(403, 'Not authorized'));
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return next(errorHandler(404, 'Course not found'));
    }

    const rows = await getCourseFeeRows(course);
    const count = (...statuses) => rows.filter(r => statuses.includes(r.status)).length;
    const sum = (field) => rows.reduce((total, r) => total + r[field], 0);

    const totalPaid = sum('paid');
    const totalBalance = sum('balance');
    const unpaidOnLeaving = sum('unpaidOnLeaving');
    // Someone who left is only expected to have paid what they paid
    const totalFees = sum('price') - unpaidOnLeaving;

    res.json({
      success: true,
      data: {
        courseCode: course.courseCode,
        courseName: course.name,
        totalStudents: rows.length,
        enrolledStudents: rows.filter(r => r.enrollment.status === 'enrolled').length,
        totalFees,
        totalPaid,
        totalBalance,
        unpaidOnLeaving,
        collectionRate: totalFees > 0 ? Math.min(100, (totalPaid / totalFees) * 100) : 0,
        paymentStatus: {
          fullyPaid: count('paid', 'overpaid'),
          partial: count('partial'),
          unpaid: count('unpaid'),
          left: count('terminated', 'discontinued')
        }
      }
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get course students payment status
// @route   GET /api/courses/:courseId/payments/students
export const getCourseStudentsPaymentStatus = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    
    if (!['admin', 'instructor'].includes(req.user.role)) {
      return next(errorHandler(403, 'Not authorized'));
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return next(errorHandler(404, 'Course not found'));
    }

    const studentsWithPayment = (await getCourseFeeRows(course)).map(row => ({
      studentId: row.student._id,
      studentName: row.student.user?.name,
      studentEmail: row.student.user?.email,
      studentStatus: row.student.status,
      admissionNumber: row.enrollment.admissionNumber,
      payment: {
        coursePrice: row.price,
        normalPrice: row.normalPrice,
        feeReason: row.feeReason,
        totalPaid: row.paid,
        balance: row.balance,
        unpaidOnLeaving: row.unpaidOnLeaving,
        percentage: row.percentage,
        status: row.status
      }
    }));

    res.json({
      success: true,
      data: {
        courseCode: course.courseCode,
        courseName: course.name,
        students: studentsWithPayment
      }
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get student course payments
// @route   GET /api/courses/:courseId/students/:studentId/payments
export const getStudentCoursePayments = async (req, res, next) => {
  try {
    const { courseId, studentId } = req.params;
    
    // Check authorization
    if (req.user.role === 'student') {
      const student = await Student.findOne({ user: req.user._id });
      if (!student || student._id.toString() !== studentId) {
        return next(errorHandler(403, 'Access denied'));
      }
    } else if (!['admin', 'instructor'].includes(req.user.role)) {
      return next(errorHandler(403, 'Access denied'));
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return next(errorHandler(404, 'Course not found'));
    }

    const student = await Student.findById(studentId).populate('user', 'name email');
    if (!student) {
      return next(errorHandler(404, 'Student not found'));
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
      status: { $in: ['enrolled', 'completed', 'dropped'] }
    }).select('admissionNumber enrollmentDate status leftReason');

    const StudentFee = mongoose.model('StudentFee');
    const Payment = mongoose.model('Payment');

    const studentFee = await StudentFee.findOne({ student: studentId });
    let coursePayment = null;
    let payments = [];

    if (studentFee) {
      coursePayment = studentFee.courses.find(
        c => c.course.toString() === courseId
      );
      if (coursePayment) {
        payments = await Payment.find({
          student: studentId,
          course: courseId
        }).sort({ paymentDate: -1 });
      }
    }

    const totalFees = coursePayment?.coursePrice ?? course.price;
    const totalPaid = coursePayment?.totalPaid || 0;
    const paymentSummary = {
      totalFees,
      normalPrice: coursePayment?.normalPrice,
      totalPaid,
      ...getCourseFee({ price: totalFees, paid: totalPaid, left: getLeftReason(enrollment) })
    };

    res.json({
      success: true,
      data: {
        student: {
          id: student._id,
          name: student.user?.name,
          email: student.user?.email,
          admissionNumber: enrollment?.admissionNumber
        },
        course: {
          id: course._id,
          code: course.courseCode,
          name: course.name,
          price: course.price
        },
        paymentSummary,
        payments: payments.map(p => ({
          id: p._id,
          amount: p.amount,
          formattedAmount: `KSh ${p.amount.toLocaleString()}`,
          date: p.paymentDate,
          method: p.paymentMethod,
          reference: p.reference,
          status: p.status
        }))
      }
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Export course payment report as CSV
// @route   GET /api/courses/:courseId/payments/export
export const exportCoursePaymentReport = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    
    if (!['admin', 'instructor'].includes(req.user.role)) {
      return next(errorHandler(403, 'Not authorized'));
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return next(errorHandler(404, 'Course not found'));
    }

    const reportData = (await getCourseFeeRows(course)).map(row => ({
      'Admission Number': row.enrollment.admissionNumber,
      'Student Name': row.student.user?.name,
      'Student Email': row.student.user?.email,
      'Course Code': course.courseCode,
      'Course Name': course.name,
      'Total Fees': row.price,
      'Normal Fee': row.normalPrice ?? row.price,
      'Reason for Different Fee': row.feeReason,
      'Amount Paid': row.paid,
      'Balance': row.balance,
      'Owed When Terminated/Discontinued': row.unpaidOnLeaving,
      'Fee Status': FEE_STATUS_LABELS[row.status],
      'Percentage': `${row.percentage}%`
    }));

    // Convert to CSV
    const headers = Object.keys(reportData[0] || {});
    const csvRows = [
      headers.join(','),
      ...reportData.map(row => 
        headers.map(header => {
          const value = row[header]?.toString() || '';
          return `"${value.replace(/"/g, '""')}"`;
        }).join(',')
      )
    ];
    const csv = csvRows.join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${course.courseCode}_payment_report.csv`);
    res.status(200).send(csv);
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};