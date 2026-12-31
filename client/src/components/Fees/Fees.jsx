// src/components/Fees/Fees.jsx
// The fees dashboard: what has been collected, how, and what is still owed.

import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router';
import { CheckCircle, Percent, TrendingUp, Wallet } from 'lucide-react';
import { paymentAPI } from '../../services/paymentAPI';
import { formatCurrency, getOwedByStatus } from '../../utils/feeFormatter';
import { getPaymentAdmissionNumber } from '../../utils/admissionNumber';
import { feesDashboardExportConfig } from '../../utils/exportConfigs';
import { BLUE, GREEN, GREY, ORANGE, VIOLET } from '../../utils/chartColors';
import { PAGE, SELECT } from '../../utils/feesStyles';
import { useSection } from '../../utils/useSection';
import { MethodRing, MoneyChart } from '../Dashboard/DashboardCharts';
import { RecentPayments } from '../Dashboard/DashboardLists';
import Figure from '../Dashboard/Figure';
import Panel from '../Dashboard/Panel';
import ExportButtons from './ExportButtons';
import { PageHeader, PayButton, RefreshButton, RowsOutline } from './FeesKit';
import OutstandingTable from './OutstandingTable';

const RECENT = 5;

// Told apart by colour-blind readers too
const STANDINGS = [
  ['Cleared', ['paid', 'overpaid'], BLUE],
  ['Balance', ['partial'], ORANGE],
  ['Not paid', ['unpaid'], GREEN],
  ['Terminated', ['terminated'], VIOLET],
  ['Discontinued', ['discontinued'], GREY]
];

const getDates = (year) => (year === 'all' ? {} : { startDate: `${year}-01-01`, endDate: `${year}-12-31T23:59:59.999Z` });

const toExportRow = (payment) => ({
  date: payment.paymentDate,
  studentName: payment.student?.user?.name || 'N/A',
  admissionNumber: getPaymentAdmissionNumber(payment),
  course: payment.course?.name || 'N/A',
  courseCode: payment.course?.courseCode || 'N/A',
  amount: payment.amount,
  payerName: payment.payerName || 'N/A',
  receiptNumber: payment.receiptNumber || 'N/A',
  reference: payment.transactionId || payment.paymentReference || 'N/A'
});

const loadCollected = async (year) => {
  const [stats, payments] = await Promise.all([
    paymentAPI.getPaymentStats(getDates(year)),
    paymentAPI.getPayments({ ...getDates(year), limit: RECENT })
  ]);
  const { totalStats, byMonth, byMethod } = stats.data.data;
  return {
    year,
    collected: totalStats[0]?.totalAmount || 0,
    paymentCount: totalStats[0]?.totalPayments || 0,
    byMonth: byMonth.map(({ _id, total, count }) => ({ month: _id, total, count })),
    byMethod: [...byMethod].sort((a, b) => b.total - a.total),
    recentPayments: payments.data.data.map(payment => ({
      id: payment._id,
      studentId: payment.student?._id,
      studentName: payment.student?.user?.name || 'N/A',
      courseName: payment.course?.name || 'N/A',
      receiptNumber: payment.receiptNumber,
      amount: payment.amount,
      method: payment.paymentMethod,
      date: payment.paymentDate
    }))
  };
};

const Standings = ({ students }) => {
  const rows = STANDINGS.map(([label, statuses, color]) => ({
    label, color,
    count: students.filter(student => statuses.includes(student.status)).length,
    owed: getOwedByStatus(students, statuses[0]).owed
  }));
  return (
    <>
      <p className="text-4xl font-bold text-gray-900">{students.length ? `${Math.round((rows[0].count / students.length) * 100)}%` : '–'}</p>
      <p className="text-sm text-gray-500 mt-1">of {students.length.toLocaleString()} students have cleared their fees</p>
      <div className="flex gap-0.5 h-4 my-5 rounded-full overflow-hidden" aria-hidden="true">
        {rows.filter(row => row.count).map(row => <div key={row.label} style={{ flex: row.count, background: row.color }} />)}
      </div>
      <ul className="divide-y divide-gray-100 text-sm mb-auto">
        {rows.map(row => (
          <li key={row.label} className="flex items-center gap-2 py-2.5 text-gray-700">
            <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: row.color }} />
            <span className="flex-1">
              {row.label}
              {row.owed > 0 && <span className="block text-xs text-gray-500">{formatCurrency(row.owed)} owed at the time</span>}
            </span>
            <span className="font-semibold text-gray-900">{row.count}</span>
          </li>
        ))}
      </ul>
    </>
  );
};

const Fees = () => {
  const navigate = useNavigate();
  const [year, setYear] = useState('all');

  const loadMoney = useCallback(() => loadCollected(year), [year]);
  // Balances are as they stand now, whichever year is chosen
  const loadBalances = useCallback(async () => {
    const [report, stats] = await Promise.all([paymentAPI.getOutstandingReport(), paymentAPI.getPaymentStats()]);
    const { byMonth } = stats.data.data;
    return {
      students: report.data.data.students,
      years: [...new Set(byMonth.map(month => month._id.slice(0, 4)))].reverse()
    };
  }, []);
  const money = useSection(loadMoney);
  const balances = useSection(loadBalances);

  const students = balances.data?.students || [];
  const owing = students.filter(student => student.totalBalance > 0);
  const owed = owing.reduce((sum, student) => sum + student.totalBalance, 0);
  const paid = students.reduce((sum, student) => sum + student.totalPaid, 0);
  const cleared = students.filter(student => ['paid', 'overpaid'].includes(student.status)).length;
  const rate = paid + owed > 0 ? (paid / (paid + owed)) * 100 : 0;

  const period = year === 'all' ? 'All time' : year;
  const moneyPanel = { data: money.data, failed: money.failed, onRetry: money.reload, isStale: money.loading && Boolean(money.data) };
  const balancePanel = { data: balances.data, failed: balances.failed, onRetry: balances.reload };
  const balanceFigure = { isReady: Boolean(balances.data), failed: balances.failed };

  const loadExport = async () => {
    const response = await paymentAPI.getPayments({ ...getDates(year), limit: 5000 });
    return response.data.data.map(toExportRow);
  };

  return (
    <div className={PAGE}>
      <PageHeader title="Fees" note="What has been collected, and what is still owed">
        <select aria-label="Period" value={year} onChange={e => setYear(e.target.value)} className={SELECT}>
          <option value="all">All time</option>
          {(balances.data?.years || (year === 'all' ? [] : [year])).map(option => <option key={option} value={option}>{option}</option>)}
        </select>
        <RefreshButton onClick={() => { money.reload(); balances.reload(); }} isLoading={money.loading || balances.loading} />
        <ExportButtons
          loadData={loadExport} config={feesDashboardExportConfig} filename="fees_dashboard_report"
          period={year === 'all' ? '' : year} disabled={!money.data || !balances.data}
          customSummaryData={{
            totalFees: paid + owed, totalCollected: money.data?.collected, outstandingBalance: owed,
            totalPayments: money.data?.paymentCount, collectionRate: rate
          }}
        />
        <PayButton onClick={() => navigate('/fees/record-payment')} />
      </PageHeader>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <Figure
          isMain label={`Collected, ${period.toLowerCase()}`} icon={TrendingUp} to="/fees/history"
          isReady={Boolean(money.data)} failed={money.failed}
          value={formatCurrency(money.data?.collected)} note={`From ${money.data?.paymentCount.toLocaleString()} payments`}
        />
        <Figure
          label="Still owed now" icon={Wallet} color="bg-orange-50 text-orange-700" {...balanceFigure}
          value={formatCurrency(owed)} note={`By ${owing.length.toLocaleString()} ${owing.length === 1 ? 'student' : 'students'}`}
        />
        <Figure
          label="Collection rate" icon={Percent} color="bg-violet-50 text-violet-700" {...balanceFigure}
          value={`${owed > 0 ? Math.min(99, Math.round(rate)) : Math.round(rate)}%`} note={`Of ${formatCurrency(paid + owed)} in fees`}
        />
        <Figure
          label="Students cleared" icon={CheckCircle} color="bg-emerald-50 text-emerald-700" {...balanceFigure}
          value={cleared.toLocaleString()} note={`Of ${students.length.toLocaleString()} with fees`}
        />
      </div>

      <div className="grid xl:grid-cols-3 gap-5">
        <Panel
          title="Money collected by month" note={period} outline="bars" className="xl:col-span-2"
          link={{ label: 'Fee reports', to: '/fees/reports' }} {...moneyPanel}
        >
          {data => <MoneyChart data={data} />}
        </Panel>
        <Panel title="How fees were paid" note={period} outline="ring" {...moneyPanel}>
          {data => <MethodRing data={data} />}
        </Panel>
      </div>

      <div className="grid xl:grid-cols-3 gap-5">
        <Panel title="Recent payments" note={period} className="xl:col-span-2" link={{ label: 'View all', to: '/fees/history' }} {...moneyPanel}>
          {data => <RecentPayments data={data} />}
        </Panel>
        <Panel title="Where students stand" note="Now" {...balancePanel}>
          {data => <Standings students={data.students} />}
        </Panel>
      </div>

      {balances.data
        ? <OutstandingTable students={students} />
        : !balances.failed && (
          <section role="status" className="bg-white rounded-2xl border border-gray-200 shadow-sm py-3">
            <span className="sr-only">Loading balances</span>
            <RowsOutline rows={4} />
          </section>
        )}
    </div>
  );
};

export default Fees;
