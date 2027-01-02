
import User from '../models/user.model.js';
import Student from '../models/student.model.js';
import Instructor from '../models/instructor.model.js';
import Course from '../models/course.model.js';
import Enrollment from '../models/enrollment.model.js';
import { errorHandler } from '../utils/error.js';
import { getAdmissionNumber } from '../utils/admissionNumbers.js';
import Referral from '../models/referral.model.js';
import { between, contains, getMonth, getPage } from '../utils/money.js';
import { dayOf } from '../utils/pastRecords.js';

const HIDDEN = '-password -resetPasswordToken -resetPasswordExpire';
const SORTS = ['name', 'role', 'createdAt'];

const isTaken = (email, id) => User.exists({ email: String(email).trim().toLowerCase(), _id: { $ne: id } });

const MOST_PICTURE = 60000; // letters, about 45 KB

// ==================== ADMIN METHODS ====================

// @desc    Get all users with pagination and filters
// @route   GET /api/users
// @access  Private (Admin only)
export const getUsers = async (req, res, next) => {
  try {
    const { page, limit, search, role, isActive, sortBy, sortOrder } = req.query;
    const match = {
      ...(role && { role: String(role) }),
      ...(isActive && { isActive: isActive === 'true' }),
      ...(search && { $or: [{ name: contains(search) }, { email: contains(search) }] })
    };
    const sort = { [SORTS.includes(sortBy) ? sortBy : 'createdAt']: sortOrder === 'asc' ? 1 : -1, _id: 1 };
    const { rows, pagination } = await getPage(User, match, { page, limit, sort }, query => query.select(`${HIDDEN} -avatarUrl`).lean());

    const students = await Student.find({ user: { $in: rows.map(user => user._id) } });
    const profiles = new Map(students.map(student => [String(student.user), student]));
    const data = rows.map(user => {
      const student = profiles.get(String(user._id));
      return {
        ...user,
        studentInfo: user.role === 'student' && student
          ? { _id: student._id, admissionNumber: getAdmissionNumber(student), studentStatus: student.status }
          : null
      };
    });
    res.json({ success: true, data, pagination });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get single user by ID
// @route   GET /api/users/:id
// @access  Private (Admin only)
export const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select(HIDDEN);
    
    if (!user) {
      return next(errorHandler(404, 'User not found'));
    }
    
    let studentInfo = null;
    if (user.role === 'student') {
      const student = await Student.findOne({ user: user._id });
      if (student) {
        studentInfo = { _id: student._id, phone: student.phone, admissionNumber: getAdmissionNumber(student) };
      }
    }
    
    let instructorInfo = null;
    if (user.role === 'instructor') {
      instructorInfo = await Instructor.findOne({ user: user._id }).select('employeeId phone');
    }
    
    res.json({
      success: true,
      data: {
        ...user.toObject(),
        studentInfo,
        instructorInfo
      }
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// Roles that only need a login. Students and instructors also need a profile,
// so they are created through POST /api/students and POST /api/instructors,
// which save the login and the profile together.
const LOGIN_ONLY_ROLES = ['admin', 'receptionist', 'parent'];

// @desc    Create new user
// @route   POST /api/users
// @access  Private (Admin only)
export const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, isActive } = req.body;
    
    if (!name || !email || !password) {
      return next(errorHandler(400, 'Name, email, and password are required'));
    }
    
    if (role === 'student' || role === 'instructor') {
      return next(errorHandler(400, `Please use the Add ${role === 'student' ? 'Student' : 'Instructor'} form to create this account`));
    }
    
    if (!LOGIN_ONLY_ROLES.includes(role)) {
      return next(errorHandler(400, 'Please choose a valid role'));
    }
    
    if (await isTaken(email)) {
      return next(errorHandler(400, 'User with this email already exists'));
    }
    
    const user = await User.create({
      name,
      email,
      password,
      role,
      isActive: isActive !== undefined ? isActive : true
    });
    
    const userData = user.toObject();
    delete userData.password;
    
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: userData
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return next(errorHandler(400, messages.join(', ')));
    }
    next(errorHandler(500, error.message));
  }
};

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private (Admin only)
export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, email, role, isActive, password } = req.body;
    
    const user = await User.findById(id);
    if (!user) {
      return next(errorHandler(404, 'User not found'));
    }
    
    if (email && await isTaken(email, user._id)) {
      return next(errorHandler(400, 'Email already in use'));
    }

    // Otherwise the last admin could lock everyone out
    if (String(user._id) === String(req.user._id) && ((role && role !== user.role) || isActive === false)) {
      return next(errorHandler(400, 'You cannot change your own role or switch off your own account'));
    }
    
    // Students and instructors need a profile as well as a login
    if (role && role !== user.role && (role === 'student' || role === 'instructor')) {
      const Profile = role === 'student' ? Student : Instructor;
      if (!(await Profile.exists({ user: user._id }))) {
        const label = role === 'student' ? 'Student' : 'Instructor';
        return next(errorHandler(400, `This user has no ${role} profile. Use the Add ${label} form to create one.`));
      }
    }
    
    if (name) user.name = name;
    if (email) user.email = email;
    if (role) user.role = role;
    if (isActive !== undefined) user.isActive = isActive;
    if (password) user.password = password;
    
    await user.save();
    
    const userData = user.toObject();
    delete userData.password;
    
    res.json({
      success: true,
      message: 'User updated successfully',
      data: userData
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return next(errorHandler(400, messages.join(', ')));
    }
    next(errorHandler(500, error.message));
  }
};

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private (Admin only)
export const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id);
    if (!user) {
      return next(errorHandler(404, 'User not found'));
    }
    
    if (user._id.toString() === req.user._id.toString()) {
      return next(errorHandler(400, 'Cannot delete your own account'));
    }
    
    if (user.role === 'student') {
      const student = await Student.findOne({ user: user._id });
      if (student) {
        const enrollments = await Enrollment.countDocuments({ student: student._id });
        if (enrollments > 0) {
          return next(errorHandler(400, `Cannot delete user with ${enrollments} enrollment(s). Remove from all courses first.`));
        }
        const referrer = student.referredBy && await Referral.findById(student.referredBy);
        if (referrer) {
          referrer.studentsReferred.pull(student._id);
          await referrer.save();
        }
        await Student.findByIdAndDelete(student._id);
      }
    }
    
    if (user.role === 'instructor') {
      const activeCourses = await Course.countDocuments({ instructor: user._id, status: 'active' });
      if (activeCourses > 0) {
        return next(errorHandler(400, `Cannot delete instructor with ${activeCourses} active course(s). Please reassign courses first.`));
      }
      await Instructor.findOneAndDelete({ user: user._id });
    }
    
    await User.findByIdAndDelete(id);
    
    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// @desc    Get user statistics
// @route   GET /api/users/stats
// @access  Private (Admin only)
export const getUserStats = async (req, res, next) => {
  try {
    const today = dayOf(new Date());
    const [roles, activeUsers, newThisMonth] = await Promise.all([
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ createdAt: between(`${getMonth(new Date())}-01`, today) })
    ]);
    const totalUsers = roles.reduce((sum, { count }) => sum + count, 0);
    res.json({
      success: true,
      data: {
        totalUsers, activeUsers, inactiveUsers: totalUsers - activeUsers, newThisMonth,
        byRole: Object.fromEntries(roles.map(({ _id, count }) => [_id, count]))
      }
    });
  } catch (error) {
    next(errorHandler(500, error.message));
  }
};

// ==================== PROFILE METHODS (For current user) ====================

// @desc    Get current user profile with role-specific data
// @route   GET /api/users/profile
// @access  Private
export const getProfile = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId).select(HIDDEN);
    
    if (!user) {
      return next(errorHandler(404, 'User not found'));
    }

    let roleData = null;

    // Fetch role-specific data
    if (user.role === 'student') {
      const student = await Student.findOne({ user: userId });
      
      if (student) {
        const enrollments = await Enrollment.find({ 
          student: student._id,
          status: { $in: ['enrolled', 'completed'] }
        }).populate('course', 'courseCode name price');
        
        roleData = {
          admissionNumber: getAdmissionNumber(student),
          status: student.status,
          studentCategory: student.studentCategory,
          enrollments: enrollments.map(e => ({
            courseId: e.course?._id,
            courseCode: e.course?.courseCode || 'N/A',
            courseName: e.course?.name || 'Unknown Course',
            admissionNumber: e.admissionNumber || 'N/A',
            status: e.status,
            enrollmentDate: e.enrollmentDate,
            grade: e.grade || 'N/A'
          })),
          completedEnrollmentsCount: enrollments.filter(e => e.status === 'completed').length,
          activeEnrollmentsCount: enrollments.filter(e => e.status === 'enrolled').length,
          hasEnrollments: enrollments.length > 0
        };
      }
    } else if (user.role === 'instructor') {
      const instructor = await Instructor.findOne({ user: userId })
        .populate('user', 'name email');
      
      if (instructor) {
        const courses = await Course.find({ 
          instructor: userId,
          status: 'active'
        }).select('courseCode name enrolledStudents');
        
        const totalStudents = courses.reduce((sum, c) => sum + (c.enrolledStudents?.length || 0), 0);
        
        roleData = {
          employeeId: instructor.employeeId,
          department: instructor.department,
          designation: instructor.designation,
          specialization: instructor.specialization,
          courses: courses.map(c => ({
            courseId: c._id,
            courseCode: c.courseCode,
            name: c.name,
            enrolledCount: c.enrolledStudents?.length || 0
          })),
          totalStudents: totalStudents,
          currentWorkload: courses.length,
          maxWorkload: instructor.maxWorkload || 5
        };
      }
    }

    // Format date of birth for response
    const userObj = user.toObject();
    if (userObj.dateOfBirth) {
      userObj.dateOfBirth = userObj.dateOfBirth.toISOString().split('T')[0];
    }

    res.json({
      success: true,
      data: {
        user: userObj,
        roleData
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    next(errorHandler(500, error.message));
  }
};

// @desc    Update current user profile
// @route   PUT /api/users/profile
// @access  Private
export const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { name, email, phone, address, dateOfBirth, gender, bio, avatarUrl } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return next(errorHandler(404, 'User not found'));
    }

    // Check if email is being changed and if it already exists
    if (email && await isTaken(email, user._id)) {
      return next(errorHandler(400, 'Email already in use'));
    }
    // The page makes the picture small before sending it
    if (avatarUrl && (avatarUrl.length > MOST_PICTURE || !/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(avatarUrl))) {
      return next(errorHandler(400, 'This picture cannot be used. Try another one.'));
    }

    // Update user fields
    if (name) user.name = name;
    if (email) user.email = email;
    if (phone !== undefined) user.phone = phone;
    if (address !== undefined) user.address = address;
    if (dateOfBirth) user.dateOfBirth = new Date(dateOfBirth);
    if (gender) user.gender = gender;
    if (bio !== undefined) user.bio = bio;
    if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;

    await user.save();

    const userData = user.toObject();
    delete userData.password;
    
    // Format date of birth for response
    if (userData.dateOfBirth) {
      userData.dateOfBirth = userData.dateOfBirth.toISOString().split('T')[0];
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: userData
    });
  } catch (error) {
    console.error('Update profile error:', error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return next(errorHandler(400, messages.join(', ')));
    }
    next(errorHandler(500, error.message));
  }
};
