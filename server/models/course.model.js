// models/course.model.js
// One intake: a course from the course list, running from a given month and year.
// The course's details and price are copied here when the intake is created, so
// later changes to the course list do not affect it.

import mongoose from 'mongoose';
import { feeLineSchema } from './courseListing.model.js';
import { hasIntakePassed } from '../utils/pastRecords.js';

const courseSchema = new mongoose.Schema({
  listing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CourseListing',
    required: [true, 'Choose a course from the course list']
  },

  // ---------- Copied from the course list ----------
  // The description, breakdown, requirements, notes and facilities can then be
  // changed for this intake. The rest stays as copied.
  courseCode: {
    type: String,
    required: [true, 'Course code is required'],
    trim: true,
    uppercase: true,
    match: [/^[A-Z]{2,4}$/, 'Course code must be 2 to 4 letters']
  },
  // Includes the level or option, such as "Masonry - Level III"
  name: {
    type: String,
    required: [true, 'Course name is required'],
    trim: true
  },
  courseType: {
    type: String,
    required: [true, 'Course type is required']
  },
  duration: { type: String, default: '' },
  certification: { type: String, default: '' },
  minimumQualification: { type: String, default: '' },
  description: {
    type: String,
    default: '',
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  courseBreakdown: {
    type: String,
    default: '',
    maxlength: [4000, 'Course breakdown cannot exceed 4000 characters']
  },
  requirements: {
    type: String,
    default: '',
    maxlength: [4000, 'Requirements cannot exceed 4000 characters']
  },
  notes: {
    type: String,
    default: '',
    maxlength: [4000, 'Additional information cannot exceed 4000 characters']
  },
  workshopRequired: { type: Boolean, default: false },
  skillsLabRequired: { type: Boolean, default: false },
  price: {
    type: Number,
    required: [true, 'Course price is required'],
    min: [0, 'Price cannot be negative']
  },
  terms: [String],
  feeLines: [feeLineSchema],

  // ---------- This intake ----------
  intakeMonth: {
    type: String,
    required: [true, 'Intake month is required'],
    enum: ['January', 'February', 'March', 'April', 'May', 'June', 
           'July', 'August', 'September', 'October', 'November', 'December']
  },
  intakeYear: {
    type: String,
    required: [true, 'Intake year is required'],
    match: [/^\d{4}$/, 'Year must be 4 digits (e.g., 2024)']
  },
  
  instructor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [function() { return !this.instructorName; }, 'Instructor is required'],
    validate: {
      validator: async function(instructorId) {
        const User = mongoose.model('User');
        const instructor = await User.findById(instructorId);
        return instructor && ['admin', 'instructor'].includes(instructor.role);
      },
      message: 'Instructor must be an instructor or admin'
    }
  },
  // Used instead of instructor when a past course was taught by someone who has
  // left and has no account
  instructorName: {
    type: String,
    trim: true,
    maxlength: [100, 'Instructor name cannot exceed 100 characters'],
    validate: {
      validator: function(name) { return !name || hasIntakePassed(this); },
      message: "An instructor's name can only be typed for an earlier intake. Choose an instructor from the list"
    }
  },
  schedule: {
    days: [{
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    }],
    time: {
      type: String,
      trim: true
    },
    room: {
      type: String,
      trim: true,
      maxlength: [50, 'Room cannot be more than 50 characters']
    }
  },
  maxStudents: {
    type: Number,
    required: [true, 'Maximum students is required'],
    min: [1, 'Maximum students must be at least 1'],
    max: [100, 'Maximum students cannot exceed 100'],
    default: 20
  },
  enrolledStudents: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student'
  }],
  status: {
    type: String,
    enum: ['active', 'inactive', 'completed', 'cancelled'],
    default: 'active'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
courseSchema.index({ instructor: 1 });
courseSchema.index({ courseType: 1 });
courseSchema.index({ intakeMonth: 1 });
courseSchema.index({ status: 1 });
// A course can run many times, but only once in the same month and year
courseSchema.index({ listing: 1, intakeMonth: 1, intakeYear: 1 }, { unique: true });

// Virtual for enrolled students count
courseSchema.virtual('enrolledCount').get(function() {
  try {
    if (!this.enrolledStudents || !Array.isArray(this.enrolledStudents)) {
      return 0;
    }
    return this.enrolledStudents.length;
  } catch (error) {
    console.error('Error in enrolledCount virtual:', error);
    return 0;
  }
});

// Virtual for available spots
courseSchema.virtual('availableSpots').get(function() {
  try {
    const maxStudents = this.maxStudents || 0;
    
    if (!this.enrolledStudents || !Array.isArray(this.enrolledStudents)) {
      return maxStudents;
    }
    
    return Math.max(0, maxStudents - this.enrolledStudents.length);
  } catch (error) {
    console.error('Error in availableSpots virtual:', error);
    return this.maxStudents || 0;
  }
});

// Virtual for isFull
courseSchema.virtual('isFull').get(function() {
  try {
    const maxStudents = this.maxStudents || 0;
    
    if (!this.enrolledStudents || !Array.isArray(this.enrolledStudents)) {
      return false;
    }
    
    return this.enrolledStudents.length >= maxStudents;
  } catch (error) {
    console.error('Error in isFull virtual:', error);
    return false;
  }
});

// Virtual for course name with its intake
courseSchema.virtual('displayName').get(function() {
  return `${this.name} (${this.intakeDisplay})`;
});

// Virtual for intake display
courseSchema.virtual('intakeDisplay').get(function() {
  return `${this.intakeMonth} ${this.intakeYear}`;
});

// Virtual for enrollment percentage
courseSchema.virtual('enrollmentPercentage').get(function() {
  try {
    const maxStudents = this.maxStudents || 1;
    
    if (!this.enrolledStudents || !Array.isArray(this.enrolledStudents)) {
      return 0;
    }
    
    return Math.min(100, Math.round((this.enrolledStudents.length / maxStudents) * 100));
  } catch (error) {
    console.error('Error in enrollmentPercentage virtual:', error);
    return 0;
  }
});

// Virtual for formatted price
courseSchema.virtual('formattedPrice').get(function() {
  return `KSh ${this.price?.toLocaleString() || '0'}`;
});

// Instance method to check if student is enrolled
courseSchema.methods.isStudentEnrolled = function(studentId) {
  try {
    if (!this.enrolledStudents || !Array.isArray(this.enrolledStudents)) {
      return false;
    }
    
    const studentIdStr = studentId?.toString();
    return this.enrolledStudents.some(id => id && id.toString() === studentIdStr);
  } catch (error) {
    console.error('Error in isStudentEnrolled:', error);
    return false;
  }
};

// Instance method to enroll student
courseSchema.methods.enrollStudent = function(studentId) {
  try {
    if (!this.enrolledStudents || !Array.isArray(this.enrolledStudents)) {
      this.enrolledStudents = [];
    }
    
    if (this.isFull) {
      throw new Error('Course is full');
    }
    if (this.isStudentEnrolled(studentId)) {
      throw new Error('Student is already enrolled');
    }
    this.enrolledStudents.push(studentId);
    return this.save();
  } catch (error) {
    throw error;
  }
};

// Instance method to remove student
courseSchema.methods.removeStudent = function(studentId) {
  try {
    if (!this.enrolledStudents || !Array.isArray(this.enrolledStudents)) {
      return this.save();
    }
    
    const studentIdStr = studentId?.toString();
    this.enrolledStudents = this.enrolledStudents.filter(id => 
      id && id.toString() !== studentIdStr
    );
    return this.save();
  } catch (error) {
    console.error('Error in removeStudent:', error);
    throw error;
  }
};

export default mongoose.model('Course', courseSchema);