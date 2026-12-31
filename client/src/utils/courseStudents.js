// Students on a course. While it runs, the ones that matter are those training
// now. Once it is finished nobody is, so everyone who enrolled is counted.

export const isFinished = (course) => course?.status === 'completed';

const trainingNow = (course) => course?.enrollmentStats?.activeEnrollments ?? course?.enrolledStudents?.length ?? 0;

export const getStudentCount = (course) => {
  if (!isFinished(course)) return trainingNow(course);
  const { completed = 0, graduated = 0, dropped = 0 } = course.enrollmentStats || {};
  return trainingNow(course) + completed + graduated + dropped;
};

/** Whether anyone ever enrolled, so there are records to keep */
export const hasHadStudents = (course) => {
  const { completed = 0, graduated = 0, dropped = 0 } = course?.enrollmentStats || {};
  return trainingNow(course) + completed + graduated + dropped > 0;
};

/** Such as "4 completed, 2 terminated or discontinued" */
export const describeOutcomes = ({ training = 0, completed = 0, dropped = 0 }) =>
  [
    training && `${training} still training`,
    completed && `${completed} completed`,
    dropped && `${dropped} terminated or discontinued`
  ].filter(Boolean).join(', ');
