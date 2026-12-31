// src/components/Fees/FeeReports.jsx
// Fee reports: collections, balances, intakes and courses, payment methods and trends.

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { CheckCircle, CreditCard, Percent, Printer, Receipt, TrendingUp, Wallet } from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import toast from 'react-hot-toast';
import { paymentAPI } from '../../services/paymentAPI';
import { courseAPI } from '../../services/courseAPI';
import {
  getChosenIntakeIds,
  getCourseOptions,
  getIntakeOptions,
  getIntakeRows,
  groupCollections
} from '../../utils/feeReportUtils';
import { formatCompact, formatCurrency, formatDate, getOwedByStatus } from '../../utils/feeFormatter';
import { getPaymentAdmissionNumber } from '../../utils/admissionNumber';
import { outstandingReportExportConfig, feesDashboardExportConfig, comparisonExportConfig } from '../../utils/exportConfigs';
import { CARD, INPUT, LABEL, PAGE, PRIMARY, SECONDARY, SELECT } from '../../utils/feesStyles';
import { MethodRing } from '../Dashboard/DashboardCharts';
import Figure from '../Dashboard/Figure';
import ExportButtons from './ExportButtons';
import FeeReportSkeleton from './FeeReportSkeleton';
import { LoadFailed, PageHeader, RefreshButton } from './FeesKit';
import IntakeCourseComparison from './IntakeCourseComparison';
import OutstandingTable from './OutstandingTable';
import PaymentHistoryTable from './PaymentHistoryTable';

const REPORTS = [
  { id: 'collection', label: 'Collections' },
  { id: 'outstanding', label: 'Outstanding' },
  { id: 'comparison', label: 'Intakes & courses' },
  { id: 'method', label: 'Payment methods' },
  { id: 'trend', label: 'Trend' }
];

const DATE_RANGES = [
  { value: 'all', label: 'All time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Last 7 days' },
  { value: 'month', label: 'Last 30 days' },
  { value: 'quarter', label: 'Last 3 months' },
  { value: 'year', label: 'Last year' },
  { value: 'custom', label: 'Custom range' }
];

const ALL_TIME = { startDate: '', endDate: '' };

// The date as YYYY-MM-DD where the user is; toISOString would give London's date
const toDateInput = (date) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const getPresetDates = (preset) => {
  const start = new Date();
  switch (preset) {
    case 'today':
      break;
    case 'week':
      start.setDate(start.getDate() - 7);
      break;
    case 'month':
      start.setMonth(start.getMonth() - 1);
      break;
    case 'quarter':
      start.setMonth(start.getMonth() - 3);
      break;
    case 'year':
      start.setFullYear(start.getFullYear() - 1);
      break;
    default:
      return ALL_TIME;
  }
  return { startDate: toDateInput(start), endDate: toDateInput(new Date()) };
};

// These are about students, so their dates are when the students enrolled
const isAboutStudents = (type) => type === 'outstanding' || type === 'comparison';

const fetchReport = async (type, { startDate, endDate }, courseId) => {
  // Payments made at any time on the last day count
  const params = { startDate, endDate: endDate && `${endDate}T23:59:59.999Z`, courseId };

  if (isAboutStudents(type)) {
    const outstanding = await paymentAPI.getOutstandingReport(params);
    return { outstandingReport: outstanding.data.data };
  }
  if (type !== 'collection') {
    const stats = await paymentAPI.getPaymentStats(params);
    return { paymentStats: stats.data.data };
  }
  const [outstanding, stats, payments] = await Promise.all([
    paymentAPI.getOutstandingReport({ courseId }),
    paymentAPI.getPaymentStats(params),
    paymentAPI.getPayments({ ...params, limit: 1000 })
  ]);
  return {
    outstandingReport: outstanding.data.data,
    paymentStats: stats.data.data,
    payments: payments.data.data
  };
};

const BLUE = '#2563eb';
const TICK = { fontSize: 12, fill: '#4b5563' };
const CHARTS = { line: LineChart, bar: BarChart, area: AreaChart };

const TrendTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const { label, total, count } = payload[0].payload;
  return (
    <div className="bg-white px-3 py-2 border border-gray-200 rounded-lg shadow-lg text-xs text-gray-600">
      <p className="text-sm font-medium text-gray-900 mb-1">{label}</p>
      <p>{formatCurrency(total)} from {count} {count === 1 ? 'payment' : 'payments'}</p>
    </div>
  );
};

const TrendChart = ({ data, type }) => {
  const Chart = CHARTS[type];
  const series = { dataKey: 'total', isAnimationActive: false };
  const line = { ...series, type: 'linear', stroke: BLUE, strokeWidth: 2.5, activeDot: { r: 6, stroke: '#fff', strokeWidth: 2 } };
  return (
    <div className="h-80">
      <ResponsiveContainer width="100%" height="100%">
        <Chart data={data} margin={{ top: 8, right: 24, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={{ stroke: '#d1d5db' }} minTickGap={16} />
          <YAxis tickFormatter={formatCompact} tick={TICK} tickLine={false} axisLine={false} width={44} />
          <Tooltip cursor={type === 'bar' ? { fill: '#f3f4f6' } : { stroke: '#d1d5db' }} content={<TrendTooltip />} />
          {type === 'line' && <Line {...line} dot={{ r: 3, fill: BLUE, strokeWidth: 0 }} />}
          {type === 'bar' && <Bar {...series} fill={BLUE} maxBarSize={32} radius={[4, 4, 0, 0]} />}
          {type === 'area' && <Area {...line} fill={BLUE} fillOpacity={0.15} />}
        </Chart>
      </ResponsiveContainer>
    </div>
  );
};

const Field = ({ id, label, children }) => (
  <div className="min-w-0">
    <label htmlFor={id} className={LABEL}>{label}</label>
    {children}
  </div>
);

const FeeReports = () => {
  const navigate = useNavigate();

  const [reportType, setReportType] = useState('collection');
  const [dateRange, setDateRange] = useState('all');
  const [dates, setDates] = useState(ALL_TIME);
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [groupBy, setGroupBy] = useState('day');
  const [intakes, setIntakes] = useState([]);
  const [course, setCourse] = useState('');
  const [intake, setIntake] = useState('');
  const [chartType, setChartType] = useState('line');

  // The page keeps its own copy of the report, so nothing loading elsewhere in
  // the app can blank it. `report.key` says which choices it is for.
  const [report, setReport] = useState({ key: null });
  const [loading, setLoading] = useState(true);
  const [failedKey, setFailedKey] = useState(null);
  const latestRequest = useRef(0);
  const courseIds = getChosenIntakeIds(intakes, course, intake);
  const reportKey = [reportType, dates.startDate, dates.endDate, courseIds].join('|');

  const loadReport = async () => {
    const request = ++latestRequest.current;
    setLoading(true);
    setFailedKey(null);
    try {
      const data = await fetchReport(reportType, dates, courseIds);
      // Another report may have been chosen while this one was loading
      if (request !== latestRequest.current) return false;
      setReport({ key: reportKey, ...data });
      return true;
    } catch (error) {
      if (request !== latestRequest.current) return false;
      console.error('Error loading reports:', error);
      setFailedKey(reportKey);
      toast.error('Failed to load report data');
      return false;
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    courseAPI.getIntakes()
      .then(response => setIntakes(response.data.data))
      .catch(() => toast.error('The courses could not be loaded to choose from'));
  }, []);

  // Load again whenever another report, course, intake or period is chosen
  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportKey]);

  const isReady = report.key === reportKey;
  const { paymentStats, outstandingReport, payments = [] } = isReady ? report : {};

  const totalCollected = paymentStats?.totalStats?.[0]?.totalAmount || 0;
  const outstandingBalance = outstandingReport?.summary?.totalOutstanding || 0;
  const totalFees = totalCollected + outstandingBalance;
  const exportSummary = {
    totalFees,
    totalCollected,
    outstandingBalance,
    totalPayments: paymentStats?.totalStats?.[0]?.totalPayments || 0,
    collectionRate: totalFees > 0 ? (totalCollected / totalFees) * 100 : 0
  };

  const outstandingStudents = outstandingReport?.students?.filter(s => s.totalBalance > 0) || [];
  const fullyPaidStudents = outstandingReport?.students?.filter(s => ['paid', 'overpaid'].includes(s.status)) || [];
  const outstandingExportSummary = {
    totalFees: outstandingReport?.summary?.totalFees || 0,
    totalOutstanding: outstandingBalance,
    totalPaid: outstandingReport?.summary?.totalPaid || 0,
    studentsWithBalance: outstandingStudents.length,
    unpaidStudents: outstandingReport?.summary?.unpaidCount || 0,
    fullyPaidStudents: fullyPaidStudents.length
  };

  const handleRefresh = async () => {
    if (await loadReport()) toast.success('Reports refreshed');
  };

  const handleCourseChange = (value) => {
    setCourse(value);
    // The course may not have run in the month chosen before
    if (!getIntakeOptions(intakes, value).includes(intake)) setIntake('');
  };

  const handleDateRangeChange = (range) => {
    setDateRange(range);
    // Custom dates take effect once they are applied
    if (range === 'custom') return;
    setCustomStartDate('');
    setCustomEndDate('');
    setDates(getPresetDates(range));
  };

  const handleCustomDateApply = () => {
    if (!customStartDate || !customEndDate) {
      toast.error('Please select both start and end dates');
    } else if (customStartDate > customEndDate) {
      toast.error('The start date must come before the end date');
    } else {
      setDates({ startDate: customStartDate, endDate: customEndDate });
    }
  };

  const trendData = groupCollections(paymentStats?.byDay, groupBy);
  const methods = {
    collected: totalCollected,
    paymentCount: exportSummary.totalPayments,
    byMethod: [...(paymentStats?.byMethod || [])].sort((a, b) => b.total - a.total)
  };

  // Prepare export data for Collection Report
  const collectionExportData = payments.map(payment => ({
    date: payment.paymentDate,
    studentName: payment.studentName || payment.student?.user?.name || 'N/A',
    admissionNumber: getPaymentAdmissionNumber(payment),
    course: payment.courseName || payment.course?.name || 'N/A',
    courseCode: payment.courseCode || payment.course?.courseCode || 'N/A',
    amount: payment.amount,
    payerName: payment.payerName || 'N/A',
    receiptNumber: payment.receiptNumber || 'N/A',
    reference: payment.transactionId || payment.paymentReference || 'N/A'
  }));

  // Prepare export data for Outstanding Report
  const outstandingExportData = outstandingReport?.students
    ?.filter(student => student.totalBalance > 0 || student.unpaidOnLeaving > 0)
    .map(student => ({
      studentName: student.studentName || 'N/A',
      admissionNumber: student.admissionNumber,
      phone: student.phone || 'N/A',
      course: student.courses?.map(c => `${c.courseName} (${c.courseCode})`).join(', ') || 'N/A',
      totalFees: student.totalFees || 0,
      totalPaid: student.totalPaid || 0,
      balance: student.totalBalance || 0,
      owedWhenEnded: student.unpaidOnLeaving || 0,
      progress: `${student.paymentPercentage || 0}%`
    })) || [];

  const terminated = getOwedByStatus(outstandingReport?.students, 'terminated');
  const discontinued = getOwedByStatus(outstandingReport?.students, 'discontinued');

  const courseOptions = getCourseOptions(intakes);
  const intakeOptions = getIntakeOptions(intakes, course);
  const exportDates = dates.startDate
    ? `${isAboutStudents(reportType) ? 'Students enrolled ' : ''}${formatDate(dates.startDate)} to ${formatDate(dates.endDate)}`
    : '';
  const exportPeriod = [
    courseOptions.find(option => option.value === course)?.label,
    intake && `${intake} intake`,
    exportDates
  ].filter(Boolean).join(', ');
  const comparisonRows = reportType === 'comparison' ? getIntakeRows(outstandingReport?.students, intakes) : [];
  const [currentConfig, currentExportData, currentExportSummary] = {
    outstanding: [outstandingReportExportConfig, outstandingExportData, outstandingExportSummary],
    comparison: [comparisonExportConfig, comparisonRows, outstandingExportSummary]
  }[reportType] || [{ ...feesDashboardExportConfig, filename: 'collection_report' }, collectionExportData, exportSummary];

  const select = `${SELECT} w-full`;
  const rate = Math.round(exportSummary.collectionRate);
  const isAboutMoney = reportType === 'collection' || reportType === 'trend';

  return (
    <div className={PAGE}>
      <PageHeader title="Fee reports" note="Choose a report, then narrow it down" onBack={() => navigate('/fees')}>
        <RefreshButton onClick={handleRefresh} isLoading={loading} />
        <button type="button" onClick={() => window.print()} className={SECONDARY}>
          <Printer className="w-4 h-4 mr-2" />
          Print
        </button>
        <ExportButtons
          data={currentExportData}
          config={currentConfig}
          filename={currentConfig.filename}
          period={exportPeriod}
          customSummaryData={currentExportSummary}
          disabled={!isReady}
        />
      </PageHeader>

      <section className={`${CARD} p-5`} aria-label="Report choices">
        <div className="flex flex-wrap gap-2 mb-5">
          {REPORTS.map(({ id, label }) => (
            <button
              key={id} type="button" aria-pressed={reportType === id} onClick={() => setReportType(id)}
              className={`h-10 px-4 rounded-full border text-sm font-medium ${
                reportType === id ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-gray-200 text-gray-700 hover:border-blue-300'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className={`grid sm:grid-cols-2 gap-4 ${isAboutMoney ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}>
          <Field id="report-course" label="Course">
            <select id="report-course" value={course} onChange={e => handleCourseChange(e.target.value)} className={select}>
              <option value="">All courses</option>
              {courseOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </Field>
          <Field id="report-intake" label="Intake">
            <select id="report-intake" value={intake} onChange={e => setIntake(e.target.value)} className={select}>
              <option value="">All intakes</option>
              {intakeOptions.map(label => <option key={label} value={label}>{label}</option>)}
            </select>
          </Field>
          <Field id="report-dates" label="Dates">
            <select id="report-dates" value={dateRange} onChange={e => handleDateRangeChange(e.target.value)} className={select}>
              {DATE_RANGES.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </Field>
          {isAboutMoney && (
            <Field id="report-group" label="Group by">
              <select id="report-group" value={groupBy} onChange={e => setGroupBy(e.target.value)} className={select}>
                <option value="day">Day</option>
                <option value="week">Week</option>
                <option value="month">Month</option>
              </select>
            </Field>
          )}
        </div>

        {dateRange === 'custom' && (
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 mt-4">
            <Field id="report-from" label="From">
              <input id="report-from" type="date" value={customStartDate} onChange={e => setCustomStartDate(e.target.value)} className={INPUT} />
            </Field>
            <Field id="report-to" label="To">
              <input id="report-to" type="date" value={customEndDate} onChange={e => setCustomEndDate(e.target.value)} className={INPUT} />
            </Field>
            <div className="flex gap-2">
              <button type="button" onClick={handleCustomDateApply} className={PRIMARY}>Apply</button>
              <button type="button" onClick={() => handleDateRangeChange('all')} className={SECONDARY}>Clear</button>
            </div>
          </div>
        )}

        {isAboutStudents(reportType) && (
          <p className="mt-4 text-sm text-gray-500">The dates are when students enrolled. Payments made since then are all counted.</p>
        )}
      </section>

      {failedKey === reportKey && !isReady && <LoadFailed onRetry={loadReport}>This report could not be loaded.</LoadFailed>}
      {!isReady && failedKey !== reportKey && <FeeReportSkeleton type={reportType} />}

      {isReady && reportType === 'collection' && (
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <Figure isMain label="Collected" icon={TrendingUp} value={formatCurrency(totalCollected)} note={`Of ${formatCurrency(totalFees)} in fees`} />
          <Figure label="Still owed now" icon={Wallet} color="bg-orange-50 text-orange-700" value={formatCurrency(outstandingBalance)}
            note={`By ${outstandingStudents.length} ${outstandingStudents.length === 1 ? 'student' : 'students'}`} />
          <Figure label="Collection rate" icon={Percent} color="bg-violet-50 text-violet-700"
            value={`${outstandingBalance > 0 ? Math.min(99, rate) : rate}%`} note="Of what was collected and is owed" />
          <Figure label="Payments" icon={Receipt} color="bg-emerald-50 text-emerald-700" value={exportSummary.totalPayments.toLocaleString()}
            note={exportSummary.totalPayments ? `${formatCurrency(Math.round(totalCollected / exportSummary.totalPayments))} on average` : 'None in this period'} />
        </div>
      )}

      {isReady && reportType === 'outstanding' && (
        <>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
            <Figure isMain label="Still owed" icon={Wallet} value={formatCurrency(outstandingBalance)}
              note={`By ${outstandingStudents.length} ${outstandingStudents.length === 1 ? 'student' : 'students'}`} />
            <Figure label="Paid" icon={CreditCard} color="bg-violet-50 text-violet-700" value={formatCurrency(outstandingExportSummary.totalPaid)}
              note={`By ${outstandingReport.summary.totalStudents} students`} />
            <Figure label="Cleared" icon={CheckCircle} color="bg-emerald-50 text-emerald-700" value={fullyPaidStudents.length}
              note="Have paid in full" />
            <Figure label="Terminated & discontinued" icon={Receipt} color="bg-gray-100 text-gray-700"
              value={formatCurrency(terminated.owed + discontinued.owed)}
              note={`Owed at the time, by ${terminated.count + discontinued.count}`} />
          </div>
          <OutstandingTable students={outstandingReport.students} showExport={false} />
        </>
      )}

      {isReady && reportType === 'comparison' && (
        <IntakeCourseComparison rows={comparisonRows} totalStudents={outstandingReport?.summary?.totalStudents} />
      )}

      {isReady && !isAboutStudents(reportType) && (
        <div className="grid xl:grid-cols-3 gap-5">
          {isAboutMoney && (
            <section className={`${CARD} p-5 xl:col-span-2`}>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="font-semibold text-gray-900">
                  Collected by {groupBy}
                </h2>
                <div className="flex rounded-lg border border-gray-300 overflow-hidden" role="group" aria-label="Kind of chart">
                  {Object.keys(CHARTS).map(type => (
                    <button
                      key={type} type="button" aria-pressed={chartType === type} onClick={() => setChartType(type)}
                      className={`h-9 px-3.5 text-sm font-medium capitalize ${chartType === type ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
              {trendData.length
                ? <TrendChart data={trendData} type={chartType} />
                : <p className="py-16 text-center text-sm text-gray-500">No payments match what you chose</p>}
            </section>
          )}
          <section className={`${CARD} p-5 ${isAboutMoney ? '' : 'xl:col-span-3'}`}>
            <h2 className="font-semibold text-gray-900 mb-4">How fees were paid</h2>
            <div className={isAboutMoney ? '' : 'max-w-md mx-auto'}><MethodRing data={methods} /></div>
          </section>
        </div>
      )}

      {isReady && reportType === 'collection' && (
        <section className={`${CARD} overflow-hidden`}>
          <h2 className="p-5 font-semibold text-gray-900">Payments</h2>
          <PaymentHistoryTable payments={payments} emptyText="No payments match what you chose" />
        </section>
      )}
    </div>
  );
};

export default FeeReports;
