// src/components/Courses/CourseTable.jsx
// The courses on one page of the list: a table, or on a phone one box for each.

import React from 'react';
import { Link } from 'react-router';
import { CalendarCheck, Edit, Eye, Trash2 } from 'lucide-react';
import { getInstructorName } from '../../utils/courseInstructor';
import { describeOutcomes, getStudentCount, hasHadStudents, isFinished } from '../../utils/courseStudents';
import { getCourseTypeStyle } from '../../utils/courseTypes';
import { ICON_BUTTON, TABLE, TD, TH } from '../../utils/feesStyles';
import { getCourseStatus } from '../../utils/statusBadges';
import { Badge } from '../Common/PageKit';

const getIntake = (course) => `${course.intakeMonth} ${course.intakeYear}`;

const Name = ({ course, note }) => {
  const { icon: Icon, badge } = getCourseTypeStyle(course.courseType);
  return (
    <Link to={`/courses/${course._id}`} className="flex items-center gap-3 min-w-0 group">
      <span className={`h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0 ${badge}`}><Icon className="w-4 h-4" /></span>
      <span className="min-w-0">
        <span className="block font-medium text-gray-900 group-hover:text-blue-700">{course.name}</span>
        <span className="block text-xs text-gray-500">{note}</span>
      </span>
    </Link>
  );
};

/** Places no longer matter once a course is finished, only who trained on it */
const Students = ({ course }) => {
  const count = getStudentCount(course);
  if (isFinished(course)) {
    const { activeEnrollments, completed = 0, graduated = 0, dropped } = course.enrollmentStats || {};
    return (
      <div className="min-w-36 max-w-48">
        <p className="font-medium text-gray-900">{count} {count === 1 ? 'student' : 'students'}</p>
        <p className="text-xs text-gray-500">{describeOutcomes({ training: activeEnrollments, completed: completed + graduated, dropped })}</p>
      </div>
    );
  }

  const places = course.maxStudents || 0;
  const filled = places > 0 ? Math.min(100, Math.round((count / places) * 100)) : 0;
  const isFull = count >= places;
  return (
    <div className="w-36">
      <p className="font-medium text-gray-900">{count} of {places}{isFull && <span className="font-normal text-red-600"> · Full</span>}</p>
      <div className="mt-1.5 h-1.5 bg-gray-100 rounded-full overflow-hidden" aria-hidden="true">
        <div className={`h-full rounded-full ${isFull ? 'bg-red-600' : filled >= 80 ? 'bg-orange-500' : 'bg-blue-600'}`} style={{ width: `${filled}%` }} />
      </div>
    </div>
  );
};

const Actions = ({ course, isAdmin, onDelete }) => {
  const label = `${course.name}, ${getIntake(course)}`;
  const isKept = hasHadStudents(course);
  return (
    <div className="flex justify-end">
      <Link to={`/courses/${course._id}`} className={ICON_BUTTON} title="View" aria-label={`View ${label}`}><Eye className="w-4 h-4" /></Link>
      {isAdmin && (
        <>
          <Link to={`/courses/${course._id}/attendance`} className={ICON_BUTTON} title="Mark attendance" aria-label={`Mark attendance for ${label}`}>
            <CalendarCheck className="w-4 h-4" />
          </Link>
          <Link to={`/courses/edit/${course._id}`} className={ICON_BUTTON} title="Edit" aria-label={`Edit ${label}`}><Edit className="w-4 h-4" /></Link>
          <span title={isKept ? 'A course that has had students cannot be deleted' : 'Delete'}>
            <button
              type="button" onClick={() => onDelete(course)} disabled={isKept} aria-label={`Delete ${label}`}
              className={`${ICON_BUTTON} not-disabled:hover:!bg-red-50 not-disabled:hover:!text-red-700`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </span>
        </>
      )}
    </div>
  );
};

const CourseTable = ({ courses, isAdmin, onDelete }) => (
  <>
    <div className="hidden md:block relative overflow-x-auto">
      <table className={TABLE}>
        <thead className="border-y border-gray-100 bg-gray-50">
          <tr>
            <th scope="col" className={`${TH} pl-5`}>Course</th>
            <th scope="col" className={TH}>Intake</th>
            <th scope="col" className={TH}>Instructor</th>
            <th scope="col" className={TH}>Schedule</th>
            <th scope="col" className={TH}>Students</th>
            <th scope="col" className={TH}>Status</th>
            <th scope="col" className={TH}><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {courses.map(course => {
            const { days, time, room } = course.schedule || {};
            const where = [days?.join(', '), room].filter(Boolean).join(' · ');
            return (
              <tr key={course._id} className="hover:bg-gray-50">
                <td className={`${TD} pl-5 min-w-56`}><Name course={course} note={`${course.courseCode} · ${course.courseType}`} /></td>
                <td className={`${TD} text-gray-900 whitespace-nowrap`}>
                  {getIntake(course)}
                  <span className="block text-xs text-gray-500">{course.duration}</span>
                </td>
                <td className={`${TD} whitespace-nowrap ${getInstructorName(course) ? 'text-gray-700' : 'text-gray-500'}`}>{getInstructorName(course) || 'Not assigned'}</td>
                <td className={TD}>
                  <span className={`block whitespace-nowrap ${time ? 'text-gray-700' : 'text-gray-500'}`}>{time || 'Time not set'}</span>
                  {where && <span className="block text-xs text-gray-500 truncate max-w-40" title={where}>{where}</span>}
                </td>
                <td className={TD}><Students course={course} /></td>
                <td className={TD}><Badge {...getCourseStatus(course.status)} /></td>
                <td className={`${TD} pr-5`}><Actions course={course} isAdmin={isAdmin} onDelete={onDelete} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>

    <ul className="md:hidden border-t border-gray-100 divide-y divide-gray-100">
      {courses.map(course => (
        <li key={course._id} className="p-4">
          <div className="flex items-start justify-between gap-3">
            <Name course={course} note={`${getIntake(course)} · ${getInstructorName(course) || 'No instructor'}`} />
            <Badge {...getCourseStatus(course.status)} />
          </div>
          <div className="mt-3 pl-12 flex flex-wrap items-center justify-between gap-2 text-sm">
            <Students course={course} />
            <Actions course={course} isAdmin={isAdmin} onDelete={onDelete} />
          </div>
        </li>
      ))}
    </ul>
  </>
);

export default CourseTable;
