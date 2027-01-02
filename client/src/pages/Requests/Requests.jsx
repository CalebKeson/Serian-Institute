// src/pages/Requests/Requests.jsx
// What people came to the college for, together with the enquiries from the website.

import React, { useState } from 'react';
import { CheckCircle, ClipboardList, Clock, Inbox, Plus, Sun } from 'lucide-react';
import RangePicker from '../../components/Attendance/RangePicker';
import { Empty, Figures, ServerPager, Tabs } from '../../components/Common/PageKit';
import Figure from '../../components/Dashboard/Figure';
import { LoadFailed, PageHeader, RefreshButton, RowsOutline, SearchBox } from '../../components/Fees/FeesKit';
import { Filter } from '../../components/Money/MoneyKit';
import DeleteRequest from '../../components/Requests/DeleteRequest';
import RequestForm from '../../components/Requests/RequestForm';
import RequestTable from '../../components/Requests/RequestTable';
import { requestAPI } from '../../services/requestAPI';
import { useAuthStore } from '../../stores/authStore';
import { useRequestStore } from '../../stores/requestStore';
import { CARD, PAGE, PRIMARY } from '../../utils/feesStyles';
import { PRIORITIES, STATUSES } from '../../utils/requests';
import { useSection } from '../../utils/useSection';
import { useServerList } from '../../utils/useServerList';

const TYPES = [['', 'All'], ['physical', 'At the college'], ['online', 'From the website']];
const NO_DATES = { startDate: '', endDate: '' };
const loadStats = async () => (await requestAPI.getStats()).data.data;

const Requests = () => {
  const role = useAuthStore(state => state.user?.role);
  const isAdmin = role === 'admin';
  const [typed, setTyped] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [dates, setDates] = useState(NO_DATES);
  const [isAdding, setIsAdding] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const stats = useSection(loadStats);
  const { rows, pagination, isReady, failed, loading, reload, search, onPage } =
    useServerList(requestAPI.getAll, typed, { type, status, priority, ...dates });
  const isFiltered = Boolean(search || type || status || priority || dates.startDate);
  const figure = { isReady: Boolean(stats.data), failed: stats.failed };

  const refresh = () => { reload(); stats.reload(); };
  const finish = () => { setIsAdding(false); setDeleting(null); refresh(); };

  return (
    <div className={PAGE}>
      <PageHeader title="Visitor requests" note={isAdmin ? 'What people came for, and who is handling it' : 'The ones you recorded, and those given to you'}>
        <RefreshButton onClick={refresh} isLoading={loading} />
        {role !== 'instructor' && (
          <button type="button" onClick={() => setIsAdding(true)} className={PRIMARY}><Plus className="w-4 h-4 mr-2" />New request</button>
        )}
      </PageHeader>

      <Figures count={4}>
        <Figure isMain icon={Clock} label="Waiting" value={stats.data?.pending.toLocaleString()} note="Nobody has started on them" {...figure} />
        <Figure icon={ClipboardList} color="bg-blue-50 text-blue-700" label="In progress" value={stats.data?.inProgress.toLocaleString()} note="Being handled" {...figure} />
        <Figure icon={Sun} color="bg-orange-50 text-orange-700" label="Today" value={stats.data?.today.toLocaleString()} note="Came in today" {...figure} />
        <Figure
          icon={CheckCircle} color="bg-emerald-50 text-emerald-700" label="Done" value={stats.data?.completed.toLocaleString()}
          note={`Out of ${stats.data?.total.toLocaleString()}`} {...figure}
        />
      </Figures>

      <Tabs label="Where they came from" tabs={TYPES} active={type} onChange={setType} />

      {failed ? <LoadFailed onRetry={reload}>The requests could not be loaded.</LoadFailed> : (
        <section className={`${CARD} overflow-hidden`} aria-label="Requests" aria-busy={loading}>
          <div className="p-5 grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center gap-2">
            <SearchBox value={typed} onChange={setTyped} placeholder="Search name, phone or details" className="w-full sm:w-72" />
            <Filter label="Any status" value={status} onChange={setStatus} options={STATUSES} />
            <Filter label="Any urgency" value={priority} onChange={setPriority} options={PRIORITIES} />
            <RangePicker onChange={setDates} start="any" />
          </div>
          {!isReady ? <RowsOutline /> : rows.length ? (
            <div className={loading ? 'opacity-60' : ''}>
              <RequestTable requests={rows} onDelete={isAdmin ? setDeleting : undefined} />
              <ServerPager pagination={pagination} onPage={onPage} noun="requests" />
            </div>
          ) : (
            <Empty icon={Inbox} title={isFiltered ? 'No requests match' : 'No requests yet'}>
              {isFiltered ? 'Try another name, status or date.' : role === 'instructor' ? 'They appear here when an admin gives you one.' : 'Record one when a visitor comes in.'}
            </Empty>
          )}
        </section>
      )}

      {isAdding && (
        <RequestForm onClose={() => setIsAdding(false)} onSaved={() => { useRequestStore.getState().fetchTodayCount(); finish(); }} />
      )}
      {deleting && <DeleteRequest request={deleting} onClose={() => setDeleting(null)} onDeleted={finish} />}
    </div>
  );
};

export default Requests;
