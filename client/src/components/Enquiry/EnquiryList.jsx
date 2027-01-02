// src/components/Enquiry/EnquiryList.jsx
// The enquiries people sent from the website.

import React, { useState } from 'react';
import { Link } from 'react-router';
import toast from 'react-hot-toast';
import { BarChart3, Clock, Footprints, Globe, Inbox, MessageSquare } from 'lucide-react';
import { getErrorMessage } from '../../services/courseListAPI';
import { requestAPI } from '../../services/requestAPI';
import { CARD, PAGE, SECONDARY } from '../../utils/feesStyles';
import { getSourceName, SOURCES, STATUSES } from '../../utils/requests';
import { useSection } from '../../utils/useSection';
import { useServerList } from '../../utils/useServerList';
import RangePicker from '../Attendance/RangePicker';
import { Empty, Figures, ServerPager } from '../Common/PageKit';
import Figure from '../Dashboard/Figure';
import { LoadFailed, PageHeader, RefreshButton, RowsOutline, SearchBox } from '../Fees/FeesKit';
import { Filter } from '../Money/MoneyKit';
import DeleteRequest from '../Requests/DeleteRequest';
import RequestTable from '../Requests/RequestTable';

const NO_DATES = { startDate: '', endDate: '' };
const loadStats = async () => (await requestAPI.getStats('online')).data.data;

const EnquiryList = () => {
  const [typed, setTyped] = useState('');
  const [status, setStatus] = useState('');
  const [source, setSource] = useState('');
  const [dates, setDates] = useState(NO_DATES);
  const [deleting, setDeleting] = useState(null);

  const stats = useSection(loadStats);
  const { rows, pagination, isReady, failed, loading, reload, search, onPage } =
    useServerList(requestAPI.getEnquiries, typed, { status, source, ...dates });
  const isFiltered = Boolean(search || status || source || dates.startDate);
  const figure = { isReady: Boolean(stats.data), failed: stats.failed };
  const top = stats.data?.topSource;

  const refresh = () => { reload(); stats.reload(); };
  const markVisited = async (enquiry) => {
    try {
      await requestAPI.markVisited(enquiry._id);
      toast.success(`${enquiry.visitorName} is marked as having visited`);
      refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className={PAGE}>
      <PageHeader title="Online enquiries" note="Sent from the website by people who want to know more">
        <RefreshButton onClick={refresh} isLoading={loading} />
        <Link to="/enquiry-analytics" className={SECONDARY}><BarChart3 className="w-4 h-4 mr-2" />Analytics</Link>
      </PageHeader>

      <Figures count={4}>
        <Figure isMain icon={Clock} label="Waiting" value={stats.data?.pending.toLocaleString()} note="Not yet replied to" {...figure} />
        <Figure icon={MessageSquare} color="bg-violet-50 text-violet-700" label="All enquiries" value={stats.data?.total.toLocaleString()} note={`${stats.data?.today} today`} {...figure} />
        <Figure icon={Footprints} color="bg-emerald-50 text-emerald-700" label="Came to the college" value={stats.data?.visited.toLocaleString()} note="After they enquired" {...figure} />
        <Figure
          icon={Globe} color="bg-blue-50 text-blue-700" label="Most came from" value={top ? getSourceName(top.source) : 'None yet'}
          note={top ? `${top.count} of ${stats.data.total} enquiries` : 'No enquiries'} {...figure}
        />
      </Figures>

      {failed ? <LoadFailed onRetry={reload}>The enquiries could not be loaded.</LoadFailed> : (
        <section className={`${CARD} overflow-hidden`} aria-label="Enquiries" aria-busy={loading}>
          <div className="p-5 grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center gap-2">
            <SearchBox value={typed} onChange={setTyped} placeholder="Search name, phone or email" className="w-full sm:w-72" />
            <Filter label="Any status" value={status} onChange={setStatus} options={STATUSES} />
            <Filter label="Any source" value={source} onChange={setSource} options={SOURCES} />
            <RangePicker onChange={setDates} start="any" />
          </div>
          {!isReady ? <RowsOutline /> : rows.length ? (
            <div className={loading ? 'opacity-60' : ''}>
              <RequestTable isOnline requests={rows} onVisited={markVisited} onDelete={setDeleting} />
              <ServerPager pagination={pagination} onPage={onPage} noun="enquiries" />
            </div>
          ) : (
            <Empty icon={Inbox} title={isFiltered ? 'No enquiries match' : 'No enquiries yet'}>
              {isFiltered ? 'Try another name, status or date.' : 'They appear here when someone fills in the form on the website.'}
            </Empty>
          )}
        </section>
      )}

      {deleting && <DeleteRequest request={deleting} onClose={() => setDeleting(null)} onDeleted={() => { setDeleting(null); refresh(); }} />}
    </div>
  );
};

export default EnquiryList;
