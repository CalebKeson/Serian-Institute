// src/components/Courses/CourseEnrollments.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import {
  ArrowLeft,
  Users,
  UserPlus,
  UserMinus,
  UserX,
  Award,
  RefreshCw,
  AlertCircle,
  Search
} from 'lucide-react';
import { useCourseStore } from '../../stores/courseStore';
import { useEnrollmentStore } from '../../stores/enrollmentStore';
import { useAuthStore } from '../../stores/authStore';
import EnrollmentTable from '../../components/Enrollment/EnrollmentTable';
import AddStudentModal from '../../components/Enrollment/AddStudentModal';
import EndTrainingModal from '../../components/Enrollment/EndTrainingModal';
import ChangeFeeModal from '../../components/Fees/ChangeFeeModal';
import ExportButtons from '../../components/Fees/ExportButtons';
import { formatCurrency } from '../../utils/feeFormatter';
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

const StatCard = ({ label, value, note, icon, color, children }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-4">
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-sm text-gray-600">{label}</p>
        <p className="mt-1 text-2xl font-semibold text-gray-900">{value}</p>
      </div>
      <div className={`p-2 rounded-lg shrink-0 ${color}`}>
        {icon}
      </div>
    </div>
    {children}
    {note && <p className="mt-1 text-xs text-gray-500">{note}</p>}
  </div>
);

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
  const filled = maxStudents > 0 ? Math.min(100, Math.round((counts.enrolled / maxStudents) * 100)) : 0;

  const typed = listSearch.trim().toLowerCase();
  const shown = inView(activeView).filter(e => !typed || [
    e.student?.user?.name, e.admissionNumber
  ].some(text => text?.toLowerCase().includes(typed)));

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

  if (loaded && !currentCourse) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
        <h3 className="mt-4 text-lg font-medium text-gray-900">Course not found</h3>
        <button
          onClick={() => navigate('/courses')}
          className="mt-6 inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium text-white bg-purple-600 hover:bg-purple-700"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Courses
        </button>
      </div>
    );
  }

  const addButton = (
    <button
      onClick={() => setShowAddModal(true)}
      className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium text-white bg-purple-600 hover:bg-purple-700"
    >
      <UserPlus className="w-4 h-4 mr-2" />
      Add Student
    </button>
  );
  const quietButton = 'inline-flex items-center px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50';

  return (
    <>
      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <button
              onClick={() => navigate(`/courses/${id}`)}
              aria-label="Back to the course"
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold text-gray-900">Enrollment Management</h1>
              {loaded ? (
                <p className="mt-1 text-gray-600">
                  <span className="font-medium text-gray-900">{currentCourse.name}</span>
                  {' • '}{currentCourse.courseCode}
                  {currentCourse.intakeMonth && ` • ${currentCourse.intakeMonth} ${currentCourse.intakeYear} intake`}
                </p>
              ) : (
                <div className="mt-2 h-4 w-64 bg-gray-200 rounded animate-pulse" />
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={handleRefresh} disabled={refreshing} className={quietButton}>
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <ExportButtons
              data={exportData}
              config={exportConfig}
              filename={`${currentCourse?.courseCode || 'course'}_enrollments`}
              disabled={shown.length === 0}
            />
            {loaded && canEnroll && addButton}
          </div>
        </div>

        {/* Totals */}
        {loaded ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Enrolled"
              value={`${counts.enrolled} of ${maxStudents}`}
              note={isFull ? 'This course is full' : `${availableSpots} places free`}
              icon={<Users className="w-5 h-5" />}
              color="bg-green-100 text-green-700"
            >
              <div className="mt-2 h-1.5 bg-gray-200 rounded-full">
                <div
                  className={`h-1.5 rounded-full ${isFull ? 'bg-red-500' : 'bg-green-500'}`}
                  style={{ width: `${filled}%` }}
                />
              </div>
            </StatCard>
            <StatCard label="Completed" value={counts.completed} icon={<Award className="w-5 h-5" />} color="bg-blue-100 text-blue-700" />
            <StatCard
              label="Terminated"
              value={counts.terminated}
              note={owedNote('terminated')}
              icon={<UserX className="w-5 h-5" />}
              color="bg-red-100 text-red-700"
            />
            <StatCard
              label="Discontinued"
              value={counts.discontinued}
              note={owedNote('discontinued')}
              icon={<UserMinus className="w-5 h-5" />}
              color="bg-orange-100 text-orange-700"
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
            {[0, 1, 2, 3].map(card => <div key={card} className="h-28 bg-gray-200 rounded-xl" />)}
          </div>
        )}

        {/* Students */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {(!loaded || enrollments.length > 0) && (
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 px-4 pt-3 lg:pt-0 border-b border-gray-200">
              <div className="flex overflow-x-auto order-2 lg:order-1">
                {VIEWS.map(view => (
                  <button
                    key={view.id}
                    onClick={() => setActiveView(view.id)}
                    aria-pressed={activeView === view.id}
                    className={`px-3 py-3 text-sm font-medium whitespace-nowrap border-b-2 ${
                      activeView === view.id
                        ? 'border-purple-600 text-purple-700'
                        : 'border-transparent text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {view.label} ({counts[view.id]})
                  </button>
                ))}
              </div>
              <div className="relative order-1 lg:order-2 lg:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={listSearch}
                  onChange={(e) => setListSearch(e.target.value)}
                  placeholder="Find a student in this course"
                  aria-label="Find a student in this course"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>
            </div>
          )}

          {loaded && enrollments.length === 0 ? (
            <div className="text-center py-14 px-4">
              <Users className="mx-auto h-10 w-10 text-gray-300" />
              <h3 className="mt-3 text-base font-medium text-gray-900">No students yet</h3>
              <p className="mt-1 mb-5 text-sm text-gray-500">Students you add to this course appear here.</p>
              {canEnroll && addButton}
            </div>
          ) : loaded && shown.length === 0 ? (
            <p className="text-center py-12 px-4 text-sm text-gray-500">
              {typed
                ? `No student here matches "${listSearch.trim()}".`
                : `No ${activeView} students in this course.`}
            </p>
          ) : (
            <EnrollmentTable
              enrollments={shown}
              loading={!loaded || refreshing}
              onUpdateEnrollment={handleUpdateStatus}
              onChangeFee={canEnroll ? setFeeEnrollment : undefined}
              onEndTraining={(enrollment, outcome) => setEnding({ enrollment, outcome })}
              currentUser={user}
              view="course"
            />
          )}
        </div>
      </div>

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
    </>
  );
};

export default CourseEnrollments;
