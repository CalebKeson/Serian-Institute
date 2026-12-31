// src/pages/Attendance/AttendanceCourseSelection.jsx
// The running courses, to choose the one to mark. Instructors see their own.

import React, { useState } from 'react';
import { Link } from 'react-router';
import { BookOpen, ChevronRight, Clock, User, Users } from 'lucide-react';
import { Card, Empty, ServerPager } from '../../components/Common/PageKit';
import { LoadFailed, PageHeader, RefreshButton, SearchBox } from '../../components/Fees/FeesKit';
import { courseAPI } from '../../services/courseAPI';
import { useAuthStore } from '../../stores/authStore';
import { getInstructorName } from '../../utils/courseInstructor';
import { getStudentCount } from '../../utils/courseStudents';
import { getCourseTypeStyle } from '../../utils/courseTypes';
import { LONG_DAY, getToday, nameDay } from '../../utils/days';
import { CARD, PAGE, SELECT } from '../../utils/feesStyles';
import { useServerList } from '../../utils/useServerList';

const GRID = 'grid sm:grid-cols-2 xl:grid-cols-3 gap-5';
const PER_PAGE = 9;

const Grey = ({ className }) => <div className={`bg-gray-200 rounded ${className}`} />;

const Outline = () => (
  <div role="status">
    <span className="sr-only">Loading the courses</span>
    <div aria-hidden="true" className={`animate-pulse ${GRID}`}>
      {[0, 1, 2, 3, 4, 5].map(card => (
        <div key={card} className={`${CARD} p-5`}>
          <div className="flex gap-3">
            <Grey className="h-10 w-10 !rounded-xl flex-shrink-0" />
            <div className="flex-1 space-y-2"><Grey className="h-4 w-40 max-w-full" /><Grey className="h-3 w-28" /></div>
          </div>
          <Grey className="mt-5 h-3 w-24" />
          <Grey className="mt-3 h-3 w-36" />
          <Grey className="mt-3 h-3 w-32" />
        </div>
      ))}
    </div>
  </div>
);

const Detail = ({ icon, children }) => {
  const Icon = icon;
  return <li className="flex items-start gap-2 min-w-0"><Icon className="w-4 h-4 mt-0.5 text-gray-400 flex-shrink-0" /><span className="min-w-0 break-words">{children}</span></li>;
};

const CourseCard = ({ course }) => {
  const { icon, badge } = getCourseTypeStyle(course.courseType);
  const Icon = icon;
  const count = getStudentCount(course);
  const { days = [], time } = course.schedule || {};
  return (
    <Link to={`/courses/${course._id}/attendance`} className={`${CARD} p-5 flex flex-col hover:shadow-md hover:border-blue-300`}>
      <div className="flex items-start gap-3">
        <span className={`h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 ${badge}`}><Icon className="w-5 h-5" /></span>
        <div className="min-w-0">
          <h2 className="font-semibold text-gray-900 break-words">{course.name}</h2>
          <p className="text-sm text-gray-500">{course.courseCode} · {course.intakeMonth} {course.intakeYear}</p>
        </div>
      </div>
      <ul className="mt-4 mb-4 space-y-1.5 text-sm text-gray-600">
        <Detail icon={Users}>{count} {count === 1 ? 'student' : 'students'}</Detail>
        <Detail icon={User}>{getInstructorName(course) || 'No instructor yet'}</Detail>
        <Detail icon={Clock}>{[days.map(day => day.slice(0, 3)).join(', '), time].filter(Boolean).join(' · ') || 'No class times yet'}</Detail>
      </ul>
      <p className="mt-auto flex items-center justify-between text-sm font-medium text-blue-700">Mark attendance<ChevronRight className="w-4 h-4" /></p>
    </Link>
  );
};

const AttendanceCourseSelection = () => {
  const isInstructor = useAuthStore(s => s.user?.role === 'instructor');
  const [typed, setTyped] = useState('');
  const [courseType, setCourseType] = useState('');
  const { rows, answer, pagination, isReady, failed, loading, reload, search, onPage } = useServerList(
    courseAPI.getCourses, typed, { courseType, status: 'active', limit: PER_PAGE, ...(isInstructor && { instructor: 'true' }) }
  );
  const isFiltered = Boolean(search || courseType);

  return (
    <div className={PAGE}>
      <PageHeader title="Attendance" note={`${nameDay(getToday(), LONG_DAY)}. Choose a course to mark.`}>
        <RefreshButton onClick={reload} isLoading={loading} />
      </PageHeader>
      <div className="flex flex-col sm:flex-row gap-3">
        <SearchBox value={typed} onChange={setTyped} placeholder="Search by course name or code" className="w-full sm:w-80" />
        <select value={courseType} onChange={event => setCourseType(event.target.value)} aria-label="Course type" className={SELECT}>
          <option value="">All types</option>
          {(answer?.totals?.courseTypes || []).map(type => <option key={type} value={type}>{type}</option>)}
        </select>
      </div>
      {failed ? <LoadFailed onRetry={reload}>The courses could not be loaded.</LoadFailed> : !isReady ? <Outline /> : rows.length ? (
        <div className={`space-y-5 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className={GRID}>{rows.map(course => <CourseCard key={course._id} course={course} />)}</div>
          {pagination.total > 1 && <div className={`${CARD} [&>div]:border-0`}><ServerPager pagination={pagination} onPage={onPage} noun="courses" /></div>}
        </div>
      ) : (
        <Card isFlush>
          <Empty icon={BookOpen} title={isFiltered ? 'No courses match' : 'No running courses'}>
            {isFiltered ? 'Try another name, code or type.' : isInstructor ? 'You have no running course. The admin assigns them.' : 'Courses marked active appear here.'}
          </Empty>
        </Card>
      )}
    </div>
  );
};

export default AttendanceCourseSelection;
