// src/pages/Dashboard/AdminDashboard.jsx
// The admin's first page: what needs attention now, and how a year is going.

import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { CreditCard, FileText, GraduationCap, MessageSquare, Receipt, RefreshCw, TrendingUp, UserPlus, Wallet } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { dashboardAPI } from '../../services/dashboardAPI';
import { formatCurrency } from '../../utils/feeFormatter';
import { useSection } from '../../utils/useSection';
import Figure from '../../components/Dashboard/Figure';
import Panel from '../../components/Dashboard/Panel';
import {
  CourseBars, EnquiryLine, IntakeColumns, MethodRing, MoneyChart, OutcomeSplit
} from '../../components/Dashboard/DashboardCharts';
import {
  AttentionList, RecentEnquiries, RecentPayments, UpcomingEvents
} from '../../components/Dashboard/DashboardLists';

const SHORTCUTS = [
  { label: 'Record payment', to: '/fees/record-payment', icon: CreditCard },
  { label: 'Add student', to: '/students/add', icon: UserPlus },
  { label: 'Record expense', to: '/expenses/add', icon: Receipt },
  { label: 'Fee reports', to: '/fees/reports', icon: FileText }
];

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  return hour < 17 ? 'Good afternoon' : 'Good evening';
};

const BigFigure = ({ value, note }) => (
  <div className="mb-auto">
    <p className="text-2xl font-bold text-gray-900">{value}</p>
    <p className="text-sm text-gray-500 mt-1">{note}</p>
  </div>
);

const AdminDashboard = () => {
  const { user } = useAuthStore();
  // Without a year, the server picks the latest one with a payment
  const [year, setYear] = useState('');
  const [course, setCourse] = useState('');

  const loadToday = useCallback(() => dashboardAPI.getToday().then(response => response.data.data), []);
  const loadOverview = useCallback(
    () => dashboardAPI.getOverview({ year: year || undefined, listing: course || undefined }).then(response => response.data.data),
    [year, course]
  );
  const today = useSection(loadToday);
  const overview = useSection(loadOverview);

  // The choices stay in place if a later load fails
  const [choices, setChoices] = useState({ years: [], courses: [] });
  useEffect(() => {
    if (overview.data) setChoices({ years: overview.data.years, courses: overview.data.courses });
  }, [overview.data]);

  const now = today.data;
  const period = overview.data;
  const chosenYear = year || period?.year || '';
  const withPeriod = (text) => (period ? `${text}, ${period.year === 'all' ? 'all time' : period.year}` : text);

  const nowPanel = { data: now, failed: today.failed, onRetry: today.reload };
  const periodPanel = { data: period, failed: overview.failed, onRetry: overview.reload, isStale: overview.loading && Boolean(period) };
  const isLoading = today.loading || overview.loading;
  const refresh = () => { today.reload(); overview.reload(); };

  const select = 'h-10 max-w-full pl-3 pr-8 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500';

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-5">
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{getGreeting()}, {user.name?.split(' ')[0]}</h1>
          <p className="mt-1 text-gray-600">
            {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Course" value={course} onChange={e => setCourse(e.target.value)} className={select}>
            <option value="">All courses</option>
            {choices.courses.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
          <select aria-label="Period" value={chosenYear} onChange={e => setYear(e.target.value)} className={select}>
            {!chosenYear && <option value="">Year</option>}
            {choices.years.map(option => <option key={option} value={option}>{option}</option>)}
            <option value="all">All time</option>
          </select>
          <button
            type="button" onClick={refresh} aria-label="Refresh the dashboard" title="Refresh"
            className="h-10 w-10 flex items-center justify-center bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
        {SHORTCUTS.map(({ label, to, icon }) => {
          const Icon = icon;
          return (
            <Link key={to} to={to} className="inline-flex items-center h-10 px-3 sm:px-4 whitespace-nowrap bg-white border border-gray-200 rounded-full text-sm font-medium text-gray-700 shadow-sm hover:border-blue-300 hover:text-blue-700">
              <Icon className="w-4 h-4 mr-2 text-blue-600" />
              {label}
            </Link>
          );
        })}
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <Figure
          isMain label={withPeriod('Fees collected')} icon={TrendingUp} to="/fees/history"
          isReady={Boolean(period)} failed={overview.failed}
          value={formatCurrency(period?.collected)}
          note={period?.previous ? `${formatCurrency(period.previous)} in ${Number(period.year) - 1}` : `From ${period?.paymentCount} payments`}
        />
        <Figure
          label="Still owed now" icon={Wallet} color="bg-orange-50 text-orange-700" to="/fees"
          isReady={Boolean(now)} failed={today.failed}
          value={formatCurrency(now?.owed.amount)}
          note={`By ${now?.owed.students} ${now?.owed.students === 1 ? 'student' : 'students'}`}
        />
        <Figure
          label="Attending now" icon={GraduationCap} color="bg-emerald-50 text-emerald-700" to="/students"
          isReady={Boolean(now)} failed={today.failed}
          value={now?.attending.toLocaleString()} note={`Of ${now?.students.toLocaleString()} students on record`}
        />
        <Figure
          label="Enquiries waiting" icon={MessageSquare} color="bg-violet-50 text-violet-700" to="/enquiries"
          isReady={Boolean(now)} failed={today.failed}
          value={now?.enquiries.count.toLocaleString()} note="Not yet replied to"
        />
      </div>

      <div className="grid xl:grid-cols-3 gap-5">
        <Panel title="Money collected by month" note={withPeriod('Fees')} outline="bars" className="xl:col-span-2" {...periodPanel}>
          {data => <MoneyChart data={data} />}
        </Panel>
        <Panel title="Needs your attention" {...nowPanel}>
          {data => <AttentionList data={data} />}
        </Panel>
      </div>

      {/* Two columns, each filling its own height however many courses there are */}
      <div className="grid xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 flex flex-col gap-5 min-w-0">
          <Panel title="Fees raised per course" note={withPeriod('Collected')} link={{ label: 'Fee reports', to: '/fees/reports' }} {...periodPanel}>
            {data => <CourseBars data={data} />}
          </Panel>
          <Panel title="Students per intake" note={withPeriod('And how they got on')} outline="bars" className="flex-1" {...periodPanel}>
            {data => <IntakeColumns data={data} />}
          </Panel>
        </div>
        <div className="flex flex-col sm:flex-row xl:flex-col gap-5 min-w-0">
          <Panel title="How fees were paid" note={withPeriod('Share of the money')} outline="ring" className="sm:flex-1 xl:flex-none" {...periodPanel}>
            {data => <MethodRing data={data} />}
          </Panel>
          <Panel title="Completion" note={withPeriod('Intakes')} className="flex-1" {...periodPanel}>
            {data => <OutcomeSplit data={data} />}
          </Panel>
        </div>
      </div>

      {/* Each appears with its first record */}
      {(period?.expenses || period?.attendance || period?.grades || now?.events.length > 0) && (
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {period?.expenses && (
            <Panel title="Expenses" note={period.year === 'all' ? 'All time' : period.year} link={{ label: 'View', to: '/expenses' }} {...periodPanel}>
              {({ expenses }) => (
                <BigFigure
                  value={formatCurrency(expenses.total)}
                  note={expenses.left < 0
                    ? `${formatCurrency(-expenses.left)} more than all income`
                    : `${formatCurrency(expenses.left)} of all income left`}
                />
              )}
            </Panel>
          )}
          {period?.attendance && (
            <Panel title="Attendance" note={period.year === 'all' ? 'All time' : period.year} link={{ label: 'View', to: '/attendance' }} {...periodPanel}>
              {({ attendance }) => <BigFigure value={`${attendance.rate}%`} note={`Present or excused, from ${attendance.records.toLocaleString()} marks`} />}
            </Panel>
          )}
          {period?.grades && (
            <Panel title="Average grade" note={period.year === 'all' ? 'All time' : period.year} link={{ label: 'View', to: '/grades' }} {...periodPanel}>
              {({ grades }) => <BigFigure value={`${grades.average}%`} note={`From ${grades.records.toLocaleString()} assessments`} />}
            </Panel>
          )}
          {now?.events.length > 0 && (
            <Panel title="Upcoming events" link={{ label: 'View', to: '/events' }} {...nowPanel}>
              {({ events }) => <UpcomingEvents events={events} />}
            </Panel>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-2 2xl:grid-cols-3 gap-5">
        <Panel
          title="Online enquiries by month" note={withPeriod('All courses')} outline="bars"
          link={{ label: 'Analytics', to: '/enquiry-analytics' }} className="lg:col-span-2 2xl:col-span-1" {...periodPanel}
        >
          {data => <EnquiryLine data={data} />}
        </Panel>
        <Panel title="Recent payments" link={{ label: 'View all', to: '/fees/history' }} {...nowPanel}>
          {data => <RecentPayments data={data} />}
        </Panel>
        <Panel title="Recent enquiries" link={{ label: 'View all', to: '/enquiries' }} {...nowPanel}>
          {data => <RecentEnquiries data={data} />}
        </Panel>
      </div>
    </div>
  );
};

export default AdminDashboard;
