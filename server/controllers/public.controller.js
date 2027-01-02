// controllers/public.controller.js
// What the website shows to people who are not signed in. Nothing else about a
// student, a price or a member of staff may be sent from here.

import CourseListing from '../models/courseListing.model.js';
import Enrollment from '../models/enrollment.model.js';
import { errorHandler } from '../utils/error.js';
import { handle } from '../utils/handle.js';

const SHOWN = 'name variant variantType duration minimumQualification description breakdown requirements';

// @route   GET /api/public/courses
// @access  Public
export const getPublicCourses = handle(async (req, res) => {
  const listings = await CourseListing.find({ isActive: true })
    .select(`${SHOWN} courseType certification`)
    .populate('courseType certification', 'name')
    .lean();

  const courses = listings.map(({ courseType, certification, ...listing }) => ({
    ...listing,
    type: courseType?.name || 'Other',
    certification: certification?.name || ''
  }));
  courses.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));
  res.json({ success: true, data: courses });
});

/**
 * "Jane Wanjiru Kamau" as "Jane W. K.": enough to compare with a certificate in
 * hand. The numbers follow each other, so full names here could be collected by anyone.
 */
const shortenName = (name) => {
  const [first = '', ...others] = String(name || '').trim().split(/\s+/);
  return [first, ...others.map(part => `${part[0].toUpperCase()}.`)].join(' ');
};

// @route   GET /api/public/certificates/:number   SBTC-CP-001-2025, as in the web address
// @access  Public
export const checkCertificate = handle(async (req, res) => {
  const admissionNumber = req.params.number.replace(/\s+/g, '').replace(/-/g, '/').toUpperCase();

  // Someone who has not finished gets the same answer as a number that does not exist
  const enrollment = await Enrollment.findOne({ admissionNumber, status: 'completed' })
    .populate({ path: 'student', select: 'user', populate: { path: 'user', select: 'name' } })
    .populate('course', 'name certification');
  if (!enrollment?.student?.user || !enrollment.course) throw errorHandler(404, 'No certificate has this number');

  res.json({
    success: true,
    data: {
      admissionNumber,
      name: shortenName(enrollment.student.user.name),
      course: enrollment.course.name,
      certification: enrollment.course.certification || '',
      completedDate: enrollment.completedDate || null
    }
  });
});
