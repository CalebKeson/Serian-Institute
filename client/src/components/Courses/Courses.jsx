// src/components/Courses/Courses.jsx
// Every intake of every course: the totals, and a list to search and filter.

import React, { useState } from 'react';
import { Link } from 'react-router';
import { BadgeCheck, BookOpen, Layers, Plus, Users } from 'lucide-react';
import { courseAPI } from '../../services/courseAPI';
import { useAuthStore } from '../../stores/authStore';
import { useCourseStore } from '../../stores/courseStore';
import { getInstructorName } from '../../utils/courseInstructor';
import { getStudentCount } from '../../utils/courseStudents';
import { courseExportConfig } from '../../utils/exportConfigs';
import { CARD, PAGE, PRIMARY, SECONDARY, SELECT } from '../../utils/feesStyles';
import { getCourseStatus } from '../../utils/statusBadges';
import { useServerList } from '../../utils/useServerList';
import { ConfirmDelete, Empty, Figures, ServerPager } from '../Common/PageKit';
import Figure from '../Dashboard/Figure';
import ExportButtons from '../Fees/ExportButtons';
import { LoadFailed, PageHeader, RowsOutline, SearchBox } from '../Fees/FeesKit';
import CourseTable from './CourseTable';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'
];
const STATUSES = ['active', 'inactive', 'completed', 'cancelled'];
const NO_FILTERS = { courseType: '', intakeMonth: '', status: '' };

const sumOf = (courses, get) => courses.reduce((sum, course) => sum + (get(course) || 0), 0);

const Filter = ({ label, value, onChange, options }) => (
  <select aria-label={label} value={value} onChange={event => onChange(event.target.value)} className={`${SELECT} w-full sm:w-auto`}>
    <option value="">{label}</option>
    {options.map(([option, text]) => <option key={option} value={option}>{text}</option>)}
  </select>
);

const Courses = () => {
  const isAdmin = useAuthStore(s => s.user?.role) === 'admin';
  const deleteCourse = useCourseStore(s => s.deleteCourse);

  const [typed, setTyped] = useState('');
  const [filters, setFilters] = useState(NO_FILTERS);
  const [deleting, setDeleting] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  const { rows, answer, pagination, isReady, failed, loading, reload, search, onPage } = useServerList(courseAPI.getCourses, typed, filters);
  const totals = answer?.totals;
  const hasFilters = Object.values(filters).some(Boolean);
  const choose = (name) => (value) => setFilters(previous => ({ ...previous, [name]: value }));
  const figure = { isReady: Boolean(totals), failed };

  // Every course that matches, not only the page on screen
  const loadExport = async () => {
    const response = await courseAPI.getCourses({ limit: Math.max(1, pagination.results), search, ...filters });
    const all = response.data.data || [];
    const totalEnrollment = sumOf(all, getStudentCount);
    const totalCapacity = sumOf(all, course => course.maxStudents);
    return {
      data: all.map(course => ({
        courseCode: course.courseCode || 'N/A',
        courseName: course.name || 'N/A',
        instructor: getInstructorName(course) || 'Unassigned',
        enrolledCount: getStudentCount(course),
        price: course.price || 0,
        certification: course.certification || 'N/A'
      })),
      summary: {
        totalCourses: all.length,
        activeCourses: all.filter(course => course.status === 'active').length,
        totalEnrollment,
        totalCapacity,
        utilizationRate: totalCapacity > 0 ? Math.round((totalEnrollment / totalCapacity) * 100) : 0,
        // What the students on these courses agreed to pay
        totalExpectedRevenue: sumOf(all, course => course.expectedRevenue)
      }
    };
  };

  const handleDelete = async () => {
    setIsBusy(true);
    const result = await deleteCourse(deleting._id);
    setIsBusy(false);
    if (!result.success) return; // the store has shown why
    setDeleting(null);
    reload();
  };

  return (
    <div className={PAGE}>
      <PageHeader title="Course Management" note="Every intake, with its instructor, schedule and students">
        <ExportButtons
          loadData={loadExport} config={courseExportConfig} filename="courses_report" includeDateRange={false}
          buttonText="Export" disabled={!pagination.results}
        />
        {isAdmin && <Link to="/courses/add" className={PRIMARY}><Plus className="w-4 h-4 mr-2" />Add course</Link>}
      </PageHeader>

      <Figures count={4}>
        <Figure isMain icon={BookOpen} label="Total courses" value={totals?.courses} note="Every intake" {...figure} />
        <Figure icon={BadgeCheck} color="bg-emerald-50 text-emerald-700" label="Active courses" value={totals?.active} note="Running now" {...figure} />
        <Figure icon={Users} color="bg-blue-50 text-blue-700" label="Total enrollment" value={totals?.students ?? totals?.enrolled} note={`${totals?.enrolled} training now`} {...figure} />
        <Figure icon={Layers} color="bg-violet-50 text-violet-700" label="Course types" value={totals?.courseTypes.length} note="With an intake" {...figure} />
      </Figures>

      {failed ? <LoadFailed onRetry={reload}>The courses could not be loaded.</LoadFailed> : (
        <section className={`${CARD} overflow-hidden`} aria-label="Courses" aria-busy={loading}>
          <div className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <SearchBox value={typed} onChange={setTyped} placeholder="Search course name or code" className="w-full xl:w-80" />
            <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2">
              <Filter label="All course types" value={filters.courseType} onChange={choose('courseType')} options={(totals?.courseTypes || []).map(type => [type, type])} />
              <Filter label="All months" value={filters.intakeMonth} onChange={choose('intakeMonth')} options={MONTHS.map(month => [month, month])} />
              <Filter label="All statuses" value={filters.status} onChange={choose('status')} options={STATUSES.map(status => [status, getCourseStatus(status).label])} />
              {hasFilters && <button type="button" onClick={() => setFilters(NO_FILTERS)} className={SECONDARY}>Clear</button>}
            </div>
          </div>
          {!isReady ? <RowsOutline /> : rows.length ? (
            <div className={loading ? 'opacity-60' : ''}>
              <CourseTable courses={rows} isAdmin={isAdmin} onDelete={setDeleting} />
              <ServerPager pagination={pagination} onPage={onPage} noun="courses" />
            </div>
          ) : (
            <Empty icon={BookOpen} title={search || hasFilters ? 'No courses match' : 'No courses yet'}>
              {search || hasFilters ? 'Try another name or filter.' : isAdmin && 'Add the first one to begin.'}
            </Empty>
          )}
        </section>
      )}

      {deleting && (
        <ConfirmDelete title="Delete course" isBusy={isBusy} onCancel={() => setDeleting(null)} onConfirm={handleDelete}>
          <p>Delete <strong>{deleting.name}</strong>, {deleting.intakeMonth} {deleting.intakeYear}? This cannot be undone.</p>
        </ConfirmDelete>
      )}
    </div>
  );
};

export default Courses;
