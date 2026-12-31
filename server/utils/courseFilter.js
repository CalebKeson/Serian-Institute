// utils/courseFilter.js
import mongoose from 'mongoose';

/**
 * The query for one intake, or for several written as "id1,id2".
 * Aggregations do not turn text into ids the way find() does, so it is done here.
 */
export const matchCourses = (courseId) => ({
  $in: String(courseId).split(',').map(id => new mongoose.Types.ObjectId(id))
});
