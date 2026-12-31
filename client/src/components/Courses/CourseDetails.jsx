// src/components/Courses/CourseDetails.jsx
// One intake of a course: its details, students, grades and fees.

import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Award, CreditCard, Edit, Percent, Plus, TrendingUp, Users, Wallet } from 'lucide-react';
import { courseAPI } from '../../services/courseAPI';
import { enrollmentAPI } from '../../services/enrollmentAPI';
import { paymentAPI } from '../../services/paymentAPI';
import { useAuthStore } from '../../stores/authStore';
import { useGradeStore } from '../../stores/gradeStore';
import { getInstructorName } from '../../utils/courseInstructor';
import { describeOutcomes, getStudentCount, isFinished } from '../../utils/courseStudents';
import { formatCurrency } from '../../utils/feeFormatter';
import { PAGE, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { formatDay } from '../../utils/formatDay';
import { getCourseStatus, getEnrollmentBadge } from '../../utils/statusBadges';
import { useSection } from '../../utils/useSection';
import { Badge, Card, ConfirmDelete, Facts, Figures, NotFound, ProfileOutline, Tabs } from '../Common/PageKit';
import Figure from '../Dashboard/Figure';
import { LoadFailed, PageHeader, Person, RefreshButton } from '../Fees/FeesKit';
import GradeEntryModal from '../Grades/GradeEntryModal';
import GradeStatistics from '../Grades/GradeStatistics';
import GradeTable from '../Grades/GradeTable';

const SHOWN = 5;
const TEXTS = [
  ['description', 'Description'], ['courseBreakdown', 'Course breakdown'], ['requirements', 'Requirements'], ['notes', 'Additional information']
];

const loadCourse = async (id, seesStudents) => {
  const course = (await courseAPI.getCourse(id)).data.data;
  if (!seesStudents) return { course, enrollments: [] };
  // Nobody is still training on a finished course, so show everyone who was on it
  const enrollments = await enrollmentAPI.getCourseEnrollments(id, isFinished(course) ? 'all' : 'enrolled');
  if (!enrollments.success) throw new Error(enrollments.message);
  return { course, enrollments: enrollments.data };
};

const Totals = ({ course }) => {
  const count = getStudentCount(course);
  const places = course.maxStudents || 0;
  const { activeEnrollments, completed = 0, graduated = 0, dropped } = course.enrollmentStats || {};
  return (
    <Figures count={4}>
      {isFinished(course) ? (
        <Figure
          icon={Users} color="bg-blue-50 text-blue-700" label="Students trained" value={count}
          note={describeOutcomes({ training: activeEnrollments, completed: completed + graduated, dropped }) || 'Nobody enrolled'}
        />
      ) : (
        <Figure
          icon={Users} color="bg-blue-50 text-blue-700" label="Students" value={`${count} of ${places}`}
          note={count >= places ? 'This course is full' : `${places - count} places free`}
        />
      )}
      <Figure
        icon={Wallet} color="bg-emerald-50 text-emerald-700" label="Course fee" value={formatCurrency(course.price || 0)}
        note={course.terms?.length > 1
          ? course.terms.map((term, i) => `${term}: ${formatCurrency(course.feeLines.reduce((sum, line) => sum + line.amounts[i], 0))}`).join(', ')
          : 'For each student'}
      />
      <Figure icon={TrendingUp} color="bg-violet-50 text-violet-700" label="Duration" value={course.duration || 'Not set'} note={`${course.intakeMonth} ${course.intakeYear} intake`} />
      <Figure icon={Award} color="bg-orange-50 text-orange-700" label="Certification" value={<span className="block text-lg leading-8 break-words">{course.certification || 'Not set'}</span>} note={course.courseType} />
    </Figures>
  );
};

const Students = ({ course, enrollments }) => (
  <Card
    title={isFinished(course) ? 'Students trained' : 'Students'}
    action={<Link to={`/courses/${course._id}/enrollments`} className="text-sm font-medium text-blue-700 hover:underline">See all</Link>}
  >
    {enrollments.length ? (
      <ul className="space-y-4">
        {enrollments.slice(0, SHOWN).map(enrollment => (
          <li key={enrollment._id} className="flex items-center justify-between gap-3">
            <Person name={enrollment.student?.user?.name} note={enrollment.admissionNumber || `Enrolled ${formatDay(enrollment.enrollmentDate)}`} />
            <Badge {...getEnrollmentBadge(enrollment)} />
          </li>
        ))}
      </ul>
    ) : <p className="text-sm text-gray-500">No students yet.</p>}
  </Card>
);

const Overview = ({ course, enrollments, seesStudents }) => {
  const { days, time, room } = course.schedule || {};
  const needs = [course.workshopRequired && 'Workshop', course.skillsLabRequired && 'Skills lab'].filter(Boolean).join(', ');
  const texts = TEXTS.filter(([key]) => course[key]);
  return (
    <div className="grid lg:grid-cols-3 gap-5 items-start">
      <div className="lg:col-span-2 space-y-5">
        <Card title="Instructor and schedule">
          <Facts
            items={[
              ['Instructor', getInstructorName(course) || 'Not assigned'],
              ['Instructor email', course.instructor?.email || (course.instructorName ? 'Past instructor, no account' : 'Not given')],
              ['Class days', days?.join(', ') || 'Not set'],
              ['Class time', time || 'Not set'],
              ['Place', room || 'Not set'],
              ['Needs', needs || 'Nothing special'],
              ['Minimum qualification', course.minimumQualification || 'Not set'],
              ['Added to the system', formatDay(course.createdAt)]
            ]}
          />
        </Card>
        <Card title="About the course">
          {texts.length ? (
            <div className="space-y-5 text-sm">
              {texts.map(([key, label]) => (
                <div key={key}>
                  <h3 className="font-medium text-gray-900">{label}</h3>
                  <p className="mt-1 text-gray-600 whitespace-pre-line break-words">{course[key]}</p>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-gray-500">Nothing has been written about this course.</p>}
        </Card>
      </div>
      {seesStudents && <Students course={course} enrollments={enrollments} />}
    </div>
  );
};

const Grades = ({ courseId, students, user, attempt }) => {
  const { courseGrades, loading, fetchCourseGrades, createGrade, updateGrade, deleteGrade, clearGrades } = useGradeStore();
  const [editing, setEditing] = useState(null); // { grade }, with no grade when adding one
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    fetchCourseGrades(courseId);
    return clearGrades;
  }, [courseId, attempt, fetchCourseGrades, clearGrades]);

  // The store shows whether each of these worked
  const handleSave = async (details) => {
    const result = editing.grade ? await updateGrade(editing.grade._id, details, courseId) : await createGrade(details);
    if (!result.success) return;
    setEditing(null);
    fetchCourseGrades(courseId);
  };
  const handleDelete = async () => {
    const result = await deleteGrade(deleting._id, courseId);
    if (result.success) setDeleting(null);
  };

  return (
    <div className="space-y-5">
      {['admin', 'instructor'].includes(user?.role) && (
        <div className="flex justify-end">
          <button type="button" onClick={() => setEditing({})} className={PRIMARY}><Plus className="w-4 h-4 mr-2" />Add grade</button>
        </div>
      )}
      <GradeTable
        grades={courseGrades} loading={loading} onEdit={grade => setEditing({ grade })} onDelete={setDeleting}
        currentUser={user} courseId={courseId} showStudentInfo showActions showFilters
      />
      {editing && (
        <GradeEntryModal
          isOpen onClose={() => setEditing(null)} onSave={handleSave} grade={editing.grade || null}
          courseId={courseId} students={students} loading={loading}
        />
      )}
      {deleting && (
        <ConfirmDelete title="Delete grade" onCancel={() => setDeleting(null)} onConfirm={handleDelete}>
          <p>Delete this grade for <strong>{deleting.student?.user?.name}</strong>? This cannot be undone.</p>
        </ConfirmDelete>
      )}
    </div>
  );
};

const Fees = ({ courseId, feesPage }) => {
  const { data, failed, reload } = useSection(useCallback(async () => {
    const summary = (await paymentAPI.getCoursePaymentSummary(courseId)).data.data;
    return summary.summary || summary;
  }, [courseId]));
  if (failed) return <LoadFailed onRetry={reload}>The fees could not be loaded.</LoadFailed>;

  const ready = { isReady: Boolean(data) };
  return (
    <div className="space-y-5">
      <Figures count={3}>
        <Figure icon={TrendingUp} color="bg-blue-50 text-blue-700" label="Expected" value={formatCurrency(data?.totalFees || 0)} note="From its students" {...ready} />
        <Figure icon={Wallet} color="bg-emerald-50 text-emerald-700" label="Collected" value={formatCurrency(data?.totalPaid || 0)} note="So far" {...ready} />
        <Figure icon={Percent} color="bg-violet-50 text-violet-700" label="Collection rate" value={`${Math.round(data?.collectionRate || 0)}%`} note="Of what is expected" {...ready} />
      </Figures>
      <Link to={feesPage} className={SECONDARY}><CreditCard className="w-4 h-4 mr-2" />See each student's fees</Link>
    </div>
  );
};

const CourseDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore(s => s.user);
  const isTeaching = ['admin', 'instructor'].includes(user?.role);
  const isStaff = isTeaching || user?.role === 'receptionist';
  const [tab, setTab] = useState('overview');
  const [attempt, setAttempt] = useState(0);
  const { data, failed, loading, reload } = useSection(useCallback(() => loadCourse(id, isStaff), [id, isStaff]));
  const goBack = () => navigate('/courses');

  if (failed) return <NotFound title="This course could not be opened" to="/courses" linkText="Back to courses" />;
  // While another course loads, the last one must not stay on screen
  if (data?.course._id !== id) return <ProfileOutline title="Course" onBack={goBack} />;

  const { course, enrollments } = data;
  const feesPage = user?.role === 'instructor' ? `/instructor/courses/${id}/fees` : `/fees/course/${id}`;
  const tabs = [['overview', 'Overview'], ['grades', 'Grades'], ['statistics', 'Grade statistics'], ...(isTeaching ? [['fees', 'Fees']] : [])];

  return (
    <div className={PAGE}>
      <PageHeader
        title={course.name} onBack={goBack}
        note={(
          <span className="flex flex-wrap items-center gap-2">
            {course.courseCode} · {course.intakeMonth} {course.intakeYear} intake
            <Badge {...getCourseStatus(course.status)} />
          </span>
        )}
      >
        <RefreshButton onClick={() => { reload(); setAttempt(count => count + 1); }} isLoading={loading} />
        {isStaff && <Link to={feesPage} className={SECONDARY}><CreditCard className="w-4 h-4 mr-2" />View fees</Link>}
        {isStaff && <Link to={`/courses/${id}/enrollments`} className={SECONDARY}><Users className="w-4 h-4 mr-2" />Manage students</Link>}
        {isTeaching && <Link to={`/courses/edit/${id}`} className={PRIMARY}><Edit className="w-4 h-4 mr-2" />Edit</Link>}
      </PageHeader>

      <Totals course={course} />

      {isStaff && <Tabs label="Parts of the course" tabs={tabs} active={tab} onChange={setTab} />}
      {tab === 'overview' && <Overview course={course} enrollments={enrollments} seesStudents={isStaff} />}
      {tab === 'grades' && <Grades courseId={id} students={enrollments.map(enrollment => enrollment.student).filter(Boolean)} user={user} attempt={attempt} />}
      {tab === 'statistics' && <GradeStatistics key={attempt} courseId={id} view="course" />}
      {tab === 'fees' && <Fees key={attempt} courseId={id} feesPage={feesPage} />}
    </div>
  );
};

export default CourseDetails;
