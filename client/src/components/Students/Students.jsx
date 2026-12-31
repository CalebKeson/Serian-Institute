// src/components/Students/Students.jsx
// Every student: how many there are, and a list to search and filter.

import React, { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { Award, GraduationCap, Plus, UserCheck, UserX, Users } from 'lucide-react';
import { studentAPI } from '../../services/studentAPI';
import { useAuthStore } from '../../stores/authStore';
import { useStudentStore } from '../../stores/studentStore';
import { getAdmissionNumber, getJoinedOn, getTrainingStatus } from '../../utils/admissionNumber';
import { studentExportConfig } from '../../utils/exportConfigs';
import { CARD, PAGE, PRIMARY } from '../../utils/feesStyles';
import { getStudentStatus } from '../../utils/statusBadges';
import { useSection } from '../../utils/useSection';
import { useServerList } from '../../utils/useServerList';
import { ConfirmDelete, Empty, Figures, ServerPager, Tabs } from '../Common/PageKit';
import Figure from '../Dashboard/Figure';
import ExportButtons from '../Fees/ExportButtons';
import { LoadFailed, PageHeader, RowsOutline, SearchBox } from '../Fees/FeesKit';
import StudentTable from './StudentTable';

const STATUSES = ['active', 'graduated', 'inactive', 'suspended'];

const Totals = ({ stats, failed }) => {
  const shared = { isReady: Boolean(stats), failed };
  return (
    <Figures count={5}>
      <Figure isMain icon={Users} label="Total students" value={stats?.total} note="Since the college began" {...shared} />
      <Figure icon={UserCheck} color="bg-emerald-50 text-emerald-700" label="Active" value={stats?.byStatus?.active || 0} note="At the college now" {...shared} />
      <Figure icon={GraduationCap} color="bg-blue-50 text-blue-700" label="Enrolled" value={stats?.enrolled} note="On a course now" {...shared} />
      <Figure icon={Award} color="bg-violet-50 text-violet-700" label="Graduated" value={stats?.graduated} note="Finished training" {...shared} />
      <Figure icon={UserX} color="bg-gray-100 text-gray-600" label="Inactive" value={stats?.byStatus?.inactive || 0} note="Stopped training" {...shared} />
    </Figures>
  );
};

const toExportRow = (student) => {
  const courses = student.admissionNumbers || [];
  return {
    studentName: student.user?.name || 'N/A',
    admissionNumber: getAdmissionNumber(student),
    email: student.user?.email || 'N/A',
    phone: student.phone || 'N/A',
    enrollmentStatus: getTrainingStatus(student),
    enrolledCourses: courses.filter(course => course.status === 'enrolled').length,
    enrollmentDate: getJoinedOn(student) || 'N/A',
    status: getStudentStatus(student.status).label,
    courses: courses.map(course => course.courseName).filter(Boolean).join(', ') || 'N/A',
    gender: student.gender || 'N/A',
    dateOfBirth: student.dateOfBirth || 'N/A',
    graduationDate: student.graduationDate || 'N/A'
  };
};

const loadStats = async () => (await studentAPI.getStudentStats()).data.data;

const Students = () => {
  const role = useAuthStore(s => s.user?.role);
  const deleteStudent = useStudentStore(s => s.deleteStudent);
  const isAdmin = role === 'admin';
  // The server does not give a receptionist the totals
  const seesTotals = isAdmin || role === 'instructor';

  const [typed, setTyped] = useState('');
  const [status, setStatus] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  const { rows, pagination, isReady, failed, loading, reload, search, onPage } = useServerList(studentAPI.getStudents, typed, { status });
  const stats = useSection(useCallback(() => (seesTotals ? loadStats() : Promise.resolve(null)), [seesTotals]));

  const byStatus = stats.data?.byStatus;
  const tabs = [
    ['', stats.data ? `All ${stats.data.total}` : 'All'],
    ...STATUSES.filter(option => option !== 'suspended' || byStatus?.suspended || status === option).map(option => [
      option, `${getStudentStatus(option).label}${byStatus ? ` ${byStatus[option] || 0}` : ''}`
    ])
  ];

  // Every student that matches, not only the page on screen
  const loadExport = async () => {
    const response = await studentAPI.getStudents({ limit: Math.max(1, pagination.results), search, status });
    const all = response.data.data || [];
    const having = (test) => all.filter(test).length;
    return {
      data: all.map(toExportRow),
      summary: {
        totalStudents: all.length,
        activeStudents: having(student => student.status === 'active'),
        enrolledStudents: having(student => getTrainingStatus(student) === 'Enrolled'),
        graduatedStudents: having(student => student.status === 'graduated'),
        inactiveStudents: having(student => student.status === 'inactive')
      }
    };
  };

  const handleDelete = async () => {
    setIsBusy(true);
    const result = await deleteStudent(deleting._id);
    setIsBusy(false);
    if (!result.success) return; // the store has shown why
    setDeleting(null);
    reload();
    stats.reload();
  };

  return (
    <div className={PAGE}>
      <PageHeader title="Student Management" note="Everyone who has trained at Serian College">
        <ExportButtons
          loadData={loadExport} config={studentExportConfig} filename="students_report" includeDateRange={false}
          buttonText="Export" disabled={!pagination.results}
        />
        {isAdmin && <Link to="/students/add" className={PRIMARY}><Plus className="w-4 h-4 mr-2" />Add student</Link>}
      </PageHeader>

      {seesTotals && <Totals stats={stats.data} failed={stats.failed} />}

      {failed ? <LoadFailed onRetry={reload}>The students could not be loaded.</LoadFailed> : (
        <section className={`${CARD} overflow-hidden`} aria-label="Students" aria-busy={loading}>
          <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <Tabs label="Filter by status" tabs={tabs} active={status} onChange={setStatus} />
            <SearchBox value={typed} onChange={setTyped} placeholder="Search name, phone, email or number" className="w-full lg:w-80 flex-shrink-0" />
          </div>
          {!isReady ? <RowsOutline /> : rows.length ? (
            <div className={loading ? 'opacity-60' : ''}>
              <StudentTable students={rows} isAdmin={isAdmin} onDelete={setDeleting} />
              <ServerPager pagination={pagination} onPage={onPage} noun="students" />
            </div>
          ) : (
            <Empty icon={Users} title={search || status ? 'No students match' : 'No students yet'}>
              {search || status ? 'Try another name or status.' : isAdmin && 'Add the first one to begin.'}
            </Empty>
          )}
        </section>
      )}

      {deleting && (
        <ConfirmDelete title="Delete student" isBusy={isBusy} onCancel={() => setDeleting(null)} onConfirm={handleDelete}>
          <p>Delete <strong>{deleting.user?.name}</strong>? This cannot be undone.</p>
        </ConfirmDelete>
      )}
    </div>
  );
};

export default Students;
