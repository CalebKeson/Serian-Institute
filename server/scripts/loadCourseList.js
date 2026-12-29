// scripts/loadCourseList.js
// Shows the courses in data/courseList.js. Nothing is saved unless you add --save.
//   npm run load-course-list             show what would be loaded
//   npm run load-course-list -- --save   add the missing entries to the database
// Entries already in the database are left exactly as they are.
import mongoose from 'mongoose';
import CourseListing from '../models/courseListing.model.js';
import CourseOption, { toKey } from '../models/courseOption.model.js';
import { courseTypes, certifications, courses } from '../data/courseList.js';

const save = process.argv.includes('--save');

const print = () => {
  console.table(courses.map((c) => {
    const listing = new CourseListing({ ...c, courseType: undefined, certification: undefined });
    return {
      Course: listing.displayName,
      Code: listing.code,
      Duration: listing.duration || '(not set)',
      Certification: c.certification,
      Payments: listing.termTotals.join(' + ') || '-',
      Total: listing.totalFee ?? 'Agreed'
    };
  }));
};

const addOptions = async (kind, names) => {
  const ids = new Map();
  let added = 0;
  for (const name of names) {
    let option = await CourseOption.findOne({ kind, key: toKey(name) });
    if (!option) {
      option = await CourseOption.create({ kind, name });
      added += 1;
    }
    ids.set(name, option._id);
  }
  console.log(`${kind}: ${added} added, ${names.length - added} already there`);
  return ids;
};

const run = async () => {
  print();
  if (!save) {
    console.log(`${courses.length} entries. Nothing was saved. Add --save to load them.`);
    return;
  }
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set');

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await Promise.all([CourseOption.init(), CourseListing.init()]);

  const typeIds = await addOptions('courseType', courseTypes);
  const certificationIds = await addOptions('certification', certifications);

  // Check every entry before saving any, so a mistake cannot leave half a list
  const listings = courses.map((c) => new CourseListing({
    ...c,
    courseType: typeIds.get(c.courseType),
    certification: certificationIds.get(c.certification)
  }));
  for (const listing of listings) await listing.validate();

  let added = 0;
  for (const listing of listings) {
    if (await CourseListing.exists({ key: listing.key })) continue;
    await listing.save();
    added += 1;
  }
  console.log(`Courses: ${added} added, ${listings.length - added} already there`);
};

try {
  await run();
} catch (error) {
  console.error('Could not load the course list:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
