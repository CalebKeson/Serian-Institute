// src/components/Students/StudentProfile.jsx
// One student: their details, courses, attendance and grades.

import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { BookOpen, CalendarDays, CreditCard, Edit, GraduationCap, Wallet } from 'lucide-react';
import { enrollmentAPI } from '../../services/enrollmentAPI';
import { paymentAPI } from '../../services/paymentAPI';
import { studentAPI } from '../../services/studentAPI';
import { useAuthStore } from '../../stores/authStore';
import { useGradeStore } from '../../stores/gradeStore';
import { getAdmissionNumber, getJoinedOn, getTrainingStatus } from '../../utils/admissionNumber';
import { formatCurrency } from '../../utils/feeFormatter';
import { CARD, PAGE, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { formatDay } from '../../utils/formatDay';
import { getStudentStatus, getTrainingBadge } from '../../utils/statusBadges';
import { useSection } from '../../utils/useSection';
import StudentAttendanceSummary from '../Attendance/StudentAttendanceSummary';
import { Badge, Card, Empty, Facts, Figures, NotFound, ProfileOutline, Tabs } from '../Common/PageKit';
import Figure from '../Dashboard/Figure';
import EnrollmentTable from '../Enrollment/EnrollmentTable';
import { PageHeader, RefreshButton } from '../Fees/FeesKit';
import GradeStatistics from '../Grades/GradeStatistics';
import GradeTable from '../Grades/GradeTable';

const GENDERS = { male: 'Male', female: 'Female', other: 'Other' };

const POINTS = {
  'A+': 4.0, A: 4.0, 'A-': 3.7,
  'B+': 3.3, B: 3.0, 'B-': 2.7,
  'C+': 2.3, C: 2.0, 'C-': 1.7,
  'D+': 1.3, D: 1.0, 'D-': 0.7,
  F: 0.0
};

const getGPA = (grades) => {
  const counted = grades.filter(grade => grade.letterGrade && grade.weight);
  const weight = counted.reduce((sum, grade) => sum + grade.weight, 0);
  const points = counted.reduce((sum, grade) => sum + (POINTS[grade.letterGrade] || 0) * grade.weight, 0);
  return weight ? (points / weight).toFixed(2) : '0.00';
};

// The page still opens when only the fees cannot be loaded
const loadFees = async (id) => {
  try {
    const { data } = await paymentAPI.getStudentFeeSummary(id);
    const fees = data.data || data;
    return fees.summary || fees.paymentSummary || fees;
  } catch {
    return null;
  }
};

const loadStudent = async (id) => {
  const [student, enrollments, fees] = await Promise.all([
    studentAPI.getStudentWithEnrollments(id),
    enrollmentAPI.getStudentEnrollments(id, 'all'),
    loadFees(id)
  ]);
  if (!enrollments.success) throw new Error(enrollments.message);
  return { student: student.data.data, enrollments: enrollments.data, fees };
};

const Overview = ({ student, joinedOn }) => {
  const { address = {}, emergencyContact: contact = {} } = student;
  const place = [address.street, address.city, [address.state, address.zipCode].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return (
    <div className="grid lg:grid-cols-3 gap-5 items-start">
      <Card title="Details" className="lg:col-span-2">
        <Facts
          items={[
            ['Email address', student.user?.email],
            ['Phone number', student.phone],
            ['Gender', GENDERS[student.gender]],
            ['Date of birth', student.dateOfBirth && formatDay(student.dateOfBirth)],
            ['Joined on', joinedOn ? formatDay(joinedOn) : 'Not enrolled yet'],
            ['Referred by', student.referredBy?.referrerName || 'Nobody recorded'],
            ['Address', place],
            ['Added to the system', formatDay(student.createdAt)]
          ]}
        />
      </Card>
      <Card title="Emergency contact">
        <Facts columns="" items={[['Name', contact.name], ['Relationship', contact.relationship], ['Phone number', contact.phone]]} />
      </Card>
    </div>
  );
};

const Courses = ({ enrollments, user }) => (
  <Card title="Courses" isFlush>
    {enrollments.length ? <EnrollmentTable enrollments={enrollments} view="student" currentUser={user} /> : (
      <Empty icon={BookOpen} title="Not on any course yet">
        {user?.role === 'admin' ? (
          <>
            <p>Open a course to enroll them on it.</p>
            <Link to="/courses" className={`${SECONDARY} mt-5`}>See the courses</Link>
          </>
        ) : 'Courses they are enrolled on appear here.'}
      </Empty>
    )}
  </Card>
);

const Grades = ({ studentId, user, attempt }) => {
  const { studentGrades, loading, fetchStudentGrades, clearGrades } = useGradeStore();
  useEffect(() => {
    fetchStudentGrades(studentId);
    return clearGrades;
  }, [studentId, attempt, fetchStudentGrades, clearGrades]);

  const grades = studentGrades || [];
  return (
    <div className="space-y-5">
      {grades.length > 0 && (
        <p className={`${CARD} px-5 py-4 text-sm text-gray-600`}>
          Grade point average <strong className="ml-1 text-lg text-gray-900">{getGPA(grades)}</strong>
        </p>
      )}
      <GradeTable grades={grades} loading={loading} currentUser={user} showStudentInfo={false} showActions showFilters />
      {grades.length > 0 && <GradeStatistics studentId={studentId} view="student" />}
    </div>
  );
};

const StudentProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore(s => s.user);
  const [tab, setTab] = useState('overview');
  const [attempt, setAttempt] = useState(0);
  const { data, failed, loading, reload } = useSection(useCallback(() => loadStudent(id), [id]));
  const goBack = () => navigate('/students');

  // While another student loads, the last one must not stay on screen
  if (failed) return <NotFound title="This student could not be opened" to="/students" linkText="Back to students" />;
  if (data?.student._id !== id) return <ProfileOutline title="Student" onBack={goBack} />;

  const { student, enrollments, fees } = data;
  const numbers = { admissionNumbers: enrollments.filter(enrollment => enrollment.admissionNumber) };
  const joinedOn = getJoinedOn(numbers);
  const having = (status) => enrollments.filter(enrollment => enrollment.status === status).length;
  const training = having('enrolled');
  const completed = having('completed');
  const feesPage = user?.role === 'instructor' ? `/instructor/students/${id}/fees` : `/fees/student/${id}`;
  const owes = fees?.totalBalance > 0;

  return (
    <div className={PAGE}>
      <PageHeader
        title={student.user?.name || 'Student'} onBack={goBack}
        note={(
          <span className="flex flex-wrap items-center gap-2">
            {getAdmissionNumber(numbers)}
            <Badge {...getStudentStatus(student.status)} />
            <Badge {...getTrainingBadge(getTrainingStatus(numbers))} />
          </span>
        )}
      >
        <RefreshButton onClick={() => { reload(); setAttempt(count => count + 1); }} isLoading={loading} />
        {user?.role !== 'student' && <Link to={feesPage} className={SECONDARY}><CreditCard className="w-4 h-4 mr-2" />View fees</Link>}
        {user?.role === 'admin' && <Link to={`/students/edit/${id}`} className={PRIMARY}><Edit className="w-4 h-4 mr-2" />Edit</Link>}
      </PageHeader>

      <Figures count={4}>
        <Figure icon={BookOpen} color="bg-blue-50 text-blue-700" label="Courses" value={enrollments.length} note={`${training} in training`} />
        <Figure icon={GraduationCap} color="bg-violet-50 text-violet-700" label="Completed" value={completed} note={completed === 1 ? 'course finished' : 'courses finished'} />
        <Figure
          icon={Wallet} color={owes ? 'bg-orange-50 text-orange-700' : 'bg-emerald-50 text-emerald-700'} label="Still owed"
          value={formatCurrency(fees?.totalBalance || 0)} note={`of ${formatCurrency(fees?.totalFees || 0)} in fees`}
          isReady={Boolean(fees)} failed={!fees}
        />
        <Figure icon={CalendarDays} color="bg-gray-100 text-gray-600" label="Joined" value={formatDay(joinedOn, '–')} note={joinedOn ? 'First course' : 'Not enrolled yet'} />
      </Figures>

      <Tabs
        label="Parts of the profile" active={tab} onChange={setTab}
        tabs={[['overview', 'Overview'], ['courses', `Courses ${enrollments.length}`], ['attendance', 'Attendance'], ['grades', 'Grades']]}
      />
      {tab === 'overview' && <Overview student={student} joinedOn={joinedOn} />}
      {tab === 'courses' && <Courses enrollments={enrollments} user={user} />}
      {tab === 'attendance' && <StudentAttendanceSummary key={attempt} studentId={id} />}
      {tab === 'grades' && <Grades studentId={id} user={user} attempt={attempt} />}
    </div>
  );
};

export default StudentProfile;
