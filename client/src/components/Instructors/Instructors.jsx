// src/components/Instructors/Instructors.jsx
// Every instructor: how many there are, and a list to search and filter.

import React, { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { Building2, CalendarOff, Plus, UserCheck, UserPlus, Users } from 'lucide-react';
import { instructorAPI } from '../../services/instructorAPI';
import { useAuthStore } from '../../stores/authStore';
import { useInstructorStore } from '../../stores/instructorStore';
import { instructorExportConfig } from '../../utils/exportConfigs';
import { CARD, PAGE, PRIMARY, SELECT } from '../../utils/feesStyles';
import { getInstructorStatus } from '../../utils/statusBadges';
import { useSection } from '../../utils/useSection';
import { useServerList } from '../../utils/useServerList';
import { ConfirmDelete, Empty, Figures, ServerPager } from '../Common/PageKit';
import Figure from '../Dashboard/Figure';
import ExportButtons from '../Fees/ExportButtons';
import { LoadFailed, PageHeader, RowsOutline, SearchBox } from '../Fees/FeesKit';
import InstructorTable from './InstructorTable';
import SalaryPaymentModal from './SalaryPaymentModal';

const STATUSES = ['active', 'inactive', 'on_leave', 'terminated', 'retired'];

const loadStats = async () => (await instructorAPI.getInstructorStats()).data.data;

const Totals = ({ stats, failed }) => {
  const shared = { isReady: Boolean(stats), failed };
  return (
    <Figures count={5}>
      <Figure isMain icon={Users} label="Total instructors" value={stats?.total} note="With an account" {...shared} />
      <Figure icon={UserCheck} color="bg-emerald-50 text-emerald-700" label="Active" value={stats?.active} note="Teaching now" {...shared} />
      <Figure icon={CalendarOff} color="bg-orange-50 text-orange-700" label="On leave" value={stats?.onLeave} note="Away for now" {...shared} />
      <Figure icon={Building2} color="bg-violet-50 text-violet-700" label="Departments" value={stats?.byDepartment.length} note="With an instructor" {...shared} />
      <Figure icon={UserPlus} color="bg-blue-50 text-blue-700" label="New this month" value={stats?.newThisMonth} note="Added to the system" {...shared} />
    </Figures>
  );
};

const Instructors = () => {
  // Only the admin gets the totals, and only the admin changes anything here
  const isAdmin = useAuthStore(s => s.user?.role) === 'admin';
  const deleteInstructor = useInstructorStore(s => s.deleteInstructor);

  const [typed, setTyped] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [paying, setPaying] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  const { rows, pagination, isReady, failed, loading, reload, search, onPage } = useServerList(instructorAPI.getInstructors, typed, { department, status });
  const stats = useSection(useCallback(() => (isAdmin ? loadStats() : Promise.resolve(null)), [isAdmin]));
  const departments = (stats.data?.byDepartment || []).map(({ _id }) => _id);
  const isFiltered = search || department || status;

  // Every instructor that matches, not only the page on screen
  const loadExport = async () => {
    const response = await instructorAPI.getInstructors({ limit: Math.max(1, pagination.results), search, department, status });
    const all = response.data.data || [];
    const having = (wanted) => all.filter(instructor => instructor.status === wanted).length;
    return {
      data: all.map(instructor => ({
        instructorName: instructor.user?.name || 'N/A',
        employeeId: instructor.employeeId || 'N/A',
        department: instructor.department || 'N/A',
        email: instructor.user?.email || 'N/A',
        phone: instructor.phone || 'N/A',
        bankName: instructor.bankAccount?.bankName || 'Not set',
        accountNumber: instructor.bankAccount?.accountNumber || 'Not set',
        salary: instructor.salary || 0
      })),
      summary: {
        totalInstructors: all.length,
        activeInstructors: having('active'),
        onLeaveInstructors: having('on_leave'),
        departmentsCount: new Set(all.map(instructor => instructor.department).filter(Boolean)).size,
        newThisMonth: stats.data?.newThisMonth || 0
      }
    };
  };

  const refresh = () => { reload(); stats.reload(); };

  const handleDelete = async () => {
    setIsBusy(true);
    const result = await deleteInstructor(deleting._id);
    setIsBusy(false);
    if (!result.success) return; // the store has shown why
    setDeleting(null);
    refresh();
  };

  return (
    <div className={PAGE}>
      <PageHeader title="Instructor Management" note="Everyone who teaches at Serian College">
        <ExportButtons
          loadData={loadExport} config={instructorExportConfig} filename="instructors_report" includeDateRange={false}
          buttonText="Export" disabled={!pagination.results}
        />
        {isAdmin && <Link to="/instructors/add" className={PRIMARY}><Plus className="w-4 h-4 mr-2" />Add instructor</Link>}
      </PageHeader>

      {isAdmin && <Totals stats={stats.data} failed={stats.failed} />}

      {failed ? <LoadFailed onRetry={reload}>The instructors could not be loaded.</LoadFailed> : (
        <section className={`${CARD} overflow-hidden`} aria-label="Instructors" aria-busy={loading}>
          <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <SearchBox value={typed} onChange={setTyped} placeholder="Search name, email or number" className="w-full lg:w-80" />
            <div className="grid grid-cols-1 sm:flex gap-2">
              {departments.length > 1 && (
                <select aria-label="Department" value={department} onChange={event => setDepartment(event.target.value)} className={`${SELECT} w-full sm:w-auto`}>
                  <option value="">All departments</option>
                  {departments.map(name => <option key={name} value={name}>{name}</option>)}
                </select>
              )}
              <select aria-label="Status" value={status} onChange={event => setStatus(event.target.value)} className={`${SELECT} w-full sm:w-auto`}>
                <option value="">All statuses</option>
                {STATUSES.map(option => <option key={option} value={option}>{getInstructorStatus(option).label}</option>)}
              </select>
            </div>
          </div>
          {!isReady ? <RowsOutline /> : rows.length ? (
            <div className={loading ? 'opacity-60' : ''}>
              <InstructorTable instructors={rows} isAdmin={isAdmin} onPay={setPaying} onDelete={setDeleting} />
              <ServerPager pagination={pagination} onPage={onPage} noun="instructors" />
            </div>
          ) : (
            <Empty icon={Users} title={isFiltered ? 'No instructors match' : 'No instructors yet'}>
              {isFiltered ? 'Try another name or filter.' : isAdmin && 'Add the first one to begin.'}
            </Empty>
          )}
        </section>
      )}

      {paying && <SalaryPaymentModal instructor={paying} onClose={() => setPaying(null)} onSuccess={refresh} />}
      {deleting && (
        <ConfirmDelete title="Delete instructor" isBusy={isBusy} onCancel={() => setDeleting(null)} onConfirm={handleDelete}>
          <p>Delete <strong>{deleting.user?.name}</strong> and their account? This cannot be undone.</p>
          <p>An instructor with active courses cannot be deleted until those are given to someone else.</p>
        </ConfirmDelete>
      )}
    </div>
  );
};

export default Instructors;
