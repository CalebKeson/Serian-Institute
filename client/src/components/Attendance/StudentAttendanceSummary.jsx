// src/components/Attendance/StudentAttendanceSummary.jsx
// One student's attendance, on their profile.

import React, { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { AlertCircle, BookOpen, CalendarCheck, CalendarDays, Clock, Percent, UserX } from 'lucide-react';
import { attendanceAPI } from '../../services/attendanceAPI';
import { CHOICES } from '../../utils/attendance';
import { SELECT, TABLE, TD, TH } from '../../utils/feesStyles';
import { useSection } from '../../utils/useSection';
import { Card, Empty, Facts, Figures } from '../Common/PageKit';
import Figure from '../Dashboard/Figure';
import { LoadFailed, PageOutline, Progress } from '../Fees/FeesKit';
import AttendanceCalendar from './AttendanceCalendar';
import RangePicker from './RangePicker';

const MANY = 3;
const days = (count) => `${count || 0} ${count === 1 ? 'day' : 'days'}`;

const CourseTable = ({ courses }) => (
  <Card title="By course" isFlush>
    {courses.length ? (
      <div className="overflow-x-auto">
        <table className={TABLE}>
          <thead className="bg-gray-50 border-y border-gray-200">
            <tr>
              <th scope="col" className={`${TH} !pl-5`}>Course</th>
              {CHOICES.map(({ key, label }) => <th key={key} scope="col" className={`${TH} text-right`}>{label}</th>)}
              <th scope="col" className={`${TH} !pr-5`}>Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {courses.map(course => (
              <tr key={course.courseId}>
                <td className={`${TD} !pl-5 min-w-48`}>
                  <Link to={`/courses/${course.courseId}`} className="font-medium text-gray-900 hover:underline">{course.courseName}</Link>
                  <p className="text-xs text-gray-500">{course.courseCode}</p>
                </td>
                {CHOICES.map(({ key }) => <td key={key} className={`${TD} text-right text-gray-700`}>{course[key]}</td>)}
                <td className={`${TD} !pr-5 min-w-40`}>
                  {course.totalClasses ? <Progress value={course.attendanceRate} label={`Attendance on ${course.courseName}`} /> : <span className="text-gray-500">Not marked</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : <Empty icon={BookOpen} title="No courses to show" />}
  </Card>
);

const StudentAttendanceSummary = ({ studentId }) => {
  const [range, setRange] = useState(null);
  const [courseId, setCourseId] = useState('');
  const load = useCallback(async () => {
    if (!range) return null;
    const [summary, courses] = await Promise.all([
      attendanceAPI.getStudentSummary(studentId, { ...range, ...(courseId && { courseId }) }),
      attendanceAPI.getStudentCourses(studentId, range)
    ]);
    return { summary: summary.data.data, courses: courses.data.data };
  }, [studentId, courseId, range]);
  const { data, failed, loading, reload } = useSection(load);
  const { summary, courses = [] } = data || {};
  const share = (key) => (summary.totalDays ? `${Math.round((summary[key] / summary.totalDays) * 100)}% of days` : 'Nothing marked');

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <RangePicker onChange={setRange} start="90" />
        {(courses.length > 1 || courseId) && (
          <select value={courseId} onChange={event => setCourseId(event.target.value)} aria-label="Course" className={SELECT}>
            <option value="">All courses</option>
            {courses.map(course => <option key={course.courseId} value={course.courseId}>{course.courseName} ({course.courseCode})</option>)}
          </select>
        )}
      </div>
      {failed ? <LoadFailed onRetry={reload}>The attendance could not be loaded.</LoadFailed> : !data ? <PageOutline label="the attendance" /> : (
        <div className={`space-y-5 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {summary.consecutiveAbsences >= MANY && (
            <p className="flex items-center gap-2 px-5 py-4 rounded-2xl bg-orange-50 text-orange-800 text-sm font-medium">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />Absent the last {summary.consecutiveAbsences} times they were marked.
            </p>
          )}
          <Figures count={5}>
            <Figure isMain icon={Percent} label="Attendance rate" value={summary.totalDays ? `${Math.round(summary.attendanceRate)}%` : '–'} note="Present or excused" />
            <Figure icon={CalendarCheck} color="bg-green-100 text-green-800" label="Present" value={summary.present} note={share('present')} />
            <Figure icon={UserX} color="bg-orange-100 text-orange-800" label="Absent" value={summary.absent} note={share('absent')} />
            <Figure icon={Clock} color="bg-purple-100 text-purple-800" label="Late" value={summary.late} note={share('late')} />
            <Figure icon={CalendarDays} color="bg-blue-100 text-blue-800" label="Excused" value={summary.excused} note={share('excused')} />
          </Figures>
          <div className="grid lg:grid-cols-3 gap-5 items-start">
            <Card className="lg:col-span-2"><AttendanceCalendar studentId={studentId} courseId={courseId} /></Card>
            <Card title="In this period">
              <Facts
                columns="grid-cols-2 lg:grid-cols-1"
                items={[
                  ['Marked', days(summary.totalDays)],
                  ['Attending without a break', days(summary.currentStreak)],
                  ['Longest time without a break', days(summary.longestStreak)],
                  ['Best day of the week', summary.bestDay === 'N/A' ? 'None yet' : summary.bestDay],
                  ['Most missed day of the week', summary.worstDay === 'N/A' ? 'None' : summary.worstDay]
                ]}
              />
            </Card>
          </div>
          <CourseTable courses={courses} />
        </div>
      )}
    </>
  );
};

export default StudentAttendanceSummary;
