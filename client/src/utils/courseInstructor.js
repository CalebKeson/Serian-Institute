// A past course can have an instructor who has left and has no account. Their
// name is then kept on the course itself, as instructorName.
export const getInstructorName = (course) =>
  course?.instructor?.name || course?.instructorName || '';
