// src/components/Courses/CourseEnrollments.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Award, UserMinus, UserPlus, Users, UserX } from 'lucide-react';
import { useCourseStore } from '../../stores/courseStore';
import { useEnrollmentStore } from '../../stores/enrollmentStore';
import { useAuthStore } from '../../stores/authStore';
import EnrollmentTable from '../../components/Enrollment/EnrollmentTable';
import AddStudentModal from '../../components/Enrollment/AddStudentModal';
import EndTrainingModal from '../../components/Enrollment/EndTrainingModal';
import { Empty, Figures, NotFound, Tabs } from '../../components/Common/PageKit';
import Figure from '../../components/Dashboard/Figure';
import { PageHeader, Pager, RefreshButton, RowsOutline, SearchBox } from '../../components/Fees/FeesKit';
import ChangeFeeModal from '../../components/Fees/ChangeFeeModal';
import ExportButtons from '../../components/Fees/ExportButtons';
import { formatCurrency } from '../../utils/feeFormatter';
import { CARD, PAGE, PRIMARY } from '../../utils/feesStyles';
import { usePages } from '../../utils/usePages';
import toast from 'react-hot-toast';

const VIEWS = [
  { id: 'all', label: 'All' },
  { id: 'enrolled', label: 'Enrolled' },
  { id: 'completed', label: 'Completed' },
  { id: 'terminated', label: 'Terminated' },
  { id: 'discontinued', label: 'Discontinued' }
];

// A dropped student is shown by why they stopped. Students dropped before
// reasons were kept count as discontinued.
const getView = (enrollment) =>
  enrollment.status === 'dropped' ? enrollment.leftReason || 'discontinued' : enrollment.status;

const CourseEnrollments = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuthStore();
  const { currentCourse, fetchCourse } = useCourseStore();
  const {
    courseEnrollments,
    availableStudents,
    searchingStudents,
    fetchCourseEnrollments,
    enrollStudent,
    updateEnrollment,
    searchAvailableStudents,
    clearAvailableStudents,
    clearEnrollments
  } = useEnrollmentStore();

  const [activeView, setActiveView] = useState('all');
  const [listSearch, setListSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [feeEnrollment, setFeeEnrollment] = useState(null);
  const [ending, setEnding] = useState(null); // { enrollment, outcome }
  const [searchTerm, setSearchTerm] = useState('');
  const [enrolling, setEnrolling] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const loadData = () => Promise.all([fetchCourse(id), fetchCourseEnrollments(id, 'all')]);

  useEffect(() => {
    setLoaded(false);
    loadData().finally(() => setLoaded(true));

    return () => {
      clearEnrollments();
      clearAvailableStudents();
    };
  }, [id]);

  // Look students up only once something is typed
  useEffect(() => {
    if (!showAddModal) return;
    clearAvailableStudents();
    const term = searchTerm.trim();
    if (!term) return;

    const timer = setTimeout(() => searchAvailableStudents(id, term), 300);
    return () => clearTimeout(timer);
  }, [searchTerm, showAddModal, id]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    setSearchTerm('');
    clearAvailableStudents();
  };

  const handleEnrollStudent = async (studentId, notes = '', enrollmentData = {}) => {
    setEnrolling(true);
    try {
      const result = await enrollStudent(id, studentId, notes, enrollmentData);
      if (!result.success) return; // the store has shown why

      closeAddModal();
      await loadData();

      const admissionNumber = result.data?.admissionNumber || result.data?.enrollment?.admissionNumber;
      toast.success(admissionNumber
        ? `Student enrolled. Admission number: ${admissionNumber}`
        : 'Student enrolled');
    } catch (error) {
      console.error('Enroll error:', error);
      toast.error('Failed to enroll student');
    } finally {
      setEnrolling(false);
    }
  };

  const handleUpdateStatus = async (enrollmentId, data) => {
    try {
      const result = await updateEnrollment(enrollmentId, data);
      if (!result.success) return; // the store has shown why
      setEnding(null);
      await loadData();
      toast.success(ending && ending.enrollment.status !== 'enrolled'
        ? 'Date changed'
        : `Student marked as ${data.leftReason || data.status}`);
    } catch (error) {
      console.error('Update status error:', error);
      toast.error('Failed to update status');
    }
  };

  const enrollments = Array.isArray(courseEnrollments) ? courseEnrollments : [];
  const canEnroll = user?.role === 'admin';
  const canSeeFees = ['admin', 'instructor'].includes(user?.role);

  const inView = (view) => view === 'all' ? enrollments : enrollments.filter(e => getView(e) === view);
  const counts = Object.fromEntries(VIEWS.map(v => [v.id, inView(v.id).length]));
  const owedWhen = (view) => inView(view).reduce((sum, e) => sum + (e.fee?.unpaidOnLeaving || 0), 0);
  const owedNote = (view) =>
    canSeeFees && counts[view] > 0 ? `${formatCurrency(owedWhen(view))} owed when ${view}` : null;

  const maxStudents = currentCourse?.maxStudents || 0;
  const availableSpots = Math.max(0, maxStudents - counts.enrolled);
  const isFull = counts.enrolled >= maxStudents;

  const typed = listSearch.trim().toLowerCase();
  const shown = inView(activeView).filter(e => !typed || [
    e.student?.user?.name, e.admissionNumber
  ].some(text => text?.toLowerCase().includes(typed)));

  const { shown: rows, pager } = usePages(shown);

  const exportData = shown.map(e => ({
    admissionNumber: e.admissionNumber || 'Not assigned',
    studentName: e.student?.user?.name || 'N/A',
    email: e.student?.user?.email || 'N/A',
    enrollmentDate: e.enrollmentDate,
    status: VIEWS.find(v => v.id === getView(e))?.label || e.status,
    endDate: e.completedDate || e.droppedDate,
    grade: e.grade || 'Not graded',
    fee: e.fee?.price || 0,
    normalFee: e.fee?.normalPrice ?? e.fee?.price ?? 0,
    feeReason: e.fee?.feeReason,
    paid: e.fee?.paid || 0,
    balance: e.fee?.balance || 0,
    unpaidOnLeaving: e.fee?.unpaidOnLeaving || 0
  }));

  const exportConfig = {
    title: `${currentCourse?.name || 'Course'} - Students`,
    columns: [
      { header: 'Admission Number', accessor: 'admissionNumber' },
      { header: 'Student Name', accessor: 'studentName' },
      { header: 'Email', accessor: 'email' },
      { header: 'Enrollment Date', accessor: 'enrollmentDate', type: 'date' },
      { header: 'Status', accessor: 'status' },
      { header: 'Date Completed/Terminated/Discontinued', accessor: 'endDate', type: 'date' },
      { header: 'Grade', accessor: 'grade' },
      ...(canSeeFees ? [
        { header: 'Fee (KSh)', accessor: 'fee', type: 'currency' },
        { header: 'Normal Fee (KSh)', accessor: 'normalFee', type: 'currency' },
        { header: 'Reason for Different Fee', accessor: 'feeReason' },
        { header: 'Paid (KSh)', accessor: 'paid', type: 'currency' },
        { header: 'Balance (KSh)', accessor: 'balance', type: 'currency' },
        { header: 'Owed When Terminated/Discontinued (KSh)', accessor: 'unpaidOnLeaving', type: 'currency' }
      ] : [])
    ]
  };

  if (loaded && !currentCourse) return <NotFound title="This course could not be opened" to="/courses" linkText="Back to courses" />;

  const addButton = (
    <button type="button" onClick={() => setShowAddModal(true)} className={PRIMARY}>
      <UserPlus className="w-4 h-4 mr-2" />
      Add student
    </button>
  );
  const figure = { isReady: loaded };

  return (
    <div className={PAGE}>
      <PageHeader
        title="Students on this course" onBack={() => navigate(`/courses/${id}`)}
        note={loaded
          ? `${currentCourse.name} · ${currentCourse.courseCode} · ${currentCourse.intakeMonth} ${currentCourse.intakeYear} intake`
          : <span aria-hidden="true" className="block mt-2 h-4 w-64 max-w-full bg-gray-200 rounded animate-pulse" />}
      >
        <RefreshButton onClick={handleRefresh} isLoading={refreshing || !loaded} />
        <ExportButtons
          data={exportData} config={exportConfig} buttonText="Export" disabled={shown.length === 0}
          filename={`${currentCourse?.courseCode || 'course'}_enrollments`}
        />
        {loaded && canEnroll && addButton}
      </PageHeader>

      <Figures count={4}>
        <Figure
          icon={Users} color="bg-blue-50 text-blue-700" label="Enrolled" value={`${counts.enrolled} of ${maxStudents}`}
          note={currentCourse?.status === 'completed' ? 'This course has finished' : isFull ? 'This course is full' : `${availableSpots} places free`} {...figure}
        />
        <Figure icon={Award} color="bg-emerald-50 text-emerald-700" label="Completed" value={counts.completed} note="Finished training" {...figure} />
        <Figure icon={UserX} color="bg-red-50 text-red-700" label="Terminated" value={counts.terminated} note={owedNote('terminated') || 'By the college'} {...figure} />
        <Figure icon={UserMinus} color="bg-orange-50 text-orange-700" label="Discontinued" value={counts.discontinued} note={owedNote('discontinued') || 'Stopped themselves'} {...figure} />
      </Figures>

      <section className={`${CARD} overflow-hidden`} aria-label="Students">
        {(!loaded || enrollments.length > 0) && (
          <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <Tabs
              label="Filter by training" active={activeView} onChange={setActiveView}
              tabs={VIEWS.map(view => [view.id, loaded ? `${view.label} ${counts[view.id]}` : view.label])}
            />
            <SearchBox value={listSearch} onChange={setListSearch} placeholder="Search name or number" className="w-full lg:w-72 flex-shrink-0" />
          </div>
        )}
        {!loaded ? <RowsOutline /> : enrollments.length === 0 ? (
          <Empty icon={Users} title="No students yet">
            <p>Students you add to this course appear here.</p>
            {canEnroll && <div className="mt-5">{addButton}</div>}
          </Empty>
        ) : shown.length === 0 ? (
          <Empty icon={Users} title={typed ? 'No students match' : `No ${activeView} students on this course`} />
        ) : (
          <div className={refreshing ? 'opacity-60' : ''}>
            <EnrollmentTable
              enrollments={rows} currentUser={user} view="course"
              onUpdateEnrollment={handleUpdateStatus}
              onChangeFee={canEnroll ? setFeeEnrollment : undefined}
              onEndTraining={(enrollment, outcome) => setEnding({ enrollment, outcome })}
            />
            <Pager {...pager} />
          </div>
        )}
      </section>

      {showAddModal && currentCourse && (
        <AddStudentModal
          course={{ ...currentCourse, enrolledCount: counts.enrolled }}
          availableStudents={availableStudents}
          searchTerm={searchTerm}
          searching={searchingStudents}
          onSearchChange={setSearchTerm}
          onEnrollStudent={handleEnrollStudent}
          onClose={closeAddModal}
          loading={enrolling}
        />
      )}

      {ending && (
        <EndTrainingModal
          enrollment={ending.enrollment}
          outcome={ending.outcome}
          onSave={handleUpdateStatus}
          onClose={() => setEnding(null)}
        />
      )}

      {feeEnrollment && (
        <ChangeFeeModal
          studentId={feeEnrollment.student._id}
          courseId={id}
          studentName={feeEnrollment.student.user?.name}
          courseName={currentCourse?.name}
          fee={feeEnrollment.fee}
          onSaved={() => {
            setFeeEnrollment(null);
            loadData();
          }}
          onClose={() => setFeeEnrollment(null)}
        />
      )}
    </div>
  );
};

export default CourseEnrollments;
