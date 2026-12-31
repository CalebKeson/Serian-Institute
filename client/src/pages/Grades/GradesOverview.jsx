// src/pages/Grades/GradesOverview.jsx
// Staff choose a course to see its grades. Students see their own.

import React, { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { BookOpen } from 'lucide-react';
import { Empty, Tabs } from '../../components/Common/PageKit';
import { LoadFailed, PageHeader, PageOutline, RefreshButton } from '../../components/Fees/FeesKit';
import CourseGrades from '../../components/Grades/CourseGrades';
import GradeStatistics from '../../components/Grades/GradeStatistics';
import GradeTable from '../../components/Grades/GradeTable';
import { courseAPI } from '../../services/courseAPI';
import { enrollmentAPI } from '../../services/enrollmentAPI';
import { gradeAPI } from '../../services/gradeAPI';
import { useAuthStore } from '../../stores/authStore';
import { CARD, LABEL, PAGE, SECONDARY, SELECT } from '../../utils/feesStyles';
import { useSection } from '../../utils/useSection';

const TABS = [['grades', 'Grades'], ['statistics', 'Statistics']];
const VIEWS = { tabs: TABS, label: 'Ways to see the grades' };

const loadMine = async () => (await gradeAPI.getMyGrades()).data.data;
const loadCourses = async () => (await courseAPI.getCourses({ limit: 1000 })).data.data;

const MyGrades = () => {
  const [tab, setTab] = useState('grades');
  const { data, failed, loading, reload } = useSection(loadMine);
  return (
    <div className={PAGE}>
      <PageHeader title="My grades" note="Grades appear here once your instructor publishes them">
        <RefreshButton onClick={reload} isLoading={loading} />
      </PageHeader>
      <Tabs {...VIEWS} active={tab} onChange={setTab} />
      {failed ? <LoadFailed onRetry={reload}>Your grades could not be loaded.</LoadFailed> : !data ? <PageOutline label="your grades" />
        : tab === 'grades' ? <GradeTable grades={data} /> : <GradeStatistics grades={data} />}
    </div>
  );
};

const CourseGradesWithStudents = ({ course, ...rest }) => {
  const { data } = useSection(useCallback(async () => {
    const answer = await enrollmentAPI.getCourseEnrollments(course._id, 'enrolled');
    return answer.success ? answer.data.map(enrollment => enrollment.student).filter(Boolean) : [];
  }, [course._id]));
  return <CourseGrades course={course} students={data || []} {...rest} />;
};

const AllGrades = () => {
  const [courseId, setCourseId] = useState('');
  const [tab, setTab] = useState('grades');
  const [attempt, setAttempt] = useState(0);
  const { data: courses, failed, loading, reload } = useSection(loadCourses);
  const course = courses?.find(({ _id }) => _id === courseId);

  return (
    <div className={PAGE}>
      <PageHeader title="Grades" note="Record grades and see how each course is doing">
        <RefreshButton onClick={() => { reload(); setAttempt(count => count + 1); }} isLoading={loading} />
        {course && <Link to={`/courses/${courseId}`} className={SECONDARY}>See the course</Link>}
      </PageHeader>
      {failed ? <LoadFailed onRetry={reload}>The courses could not be loaded.</LoadFailed> : !courses ? <PageOutline label="the courses" /> : (
        <>
          <div className={`${CARD} p-5`}>
            <label htmlFor="course" className={LABEL}>Course</label>
            <select id="course" value={courseId} onChange={event => setCourseId(event.target.value)} className={`${SELECT} w-full sm:w-[28rem]`}>
              <option value="">Choose a course</option>
              {courses.map(({ _id, name, courseCode, intakeMonth, intakeYear }) => (
                <option key={_id} value={_id}>{name}, {intakeMonth} {intakeYear} ({courseCode})</option>
              ))}
            </select>
          </div>
          {course ? (
            <>
              <Tabs {...VIEWS} active={tab} onChange={setTab} />
              <CourseGradesWithStudents key={courseId} course={course} attempt={attempt} isStatistics={tab === 'statistics'} />
            </>
          ) : <section className={CARD}><Empty icon={BookOpen} title="No course chosen">Choose a course above to see its grades.</Empty></section>}
        </>
      )}
    </div>
  );
};

const GradesOverview = () => (useAuthStore(s => s.user?.role) === 'student' ? <MyGrades /> : <AllGrades />);

export default GradesOverview;
