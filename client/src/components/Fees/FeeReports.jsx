// src/components/Fees/FeeReports.jsx - COMPLETE FIXED VERSION

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import {
  ArrowLeft,
  FileText,
  TrendingUp,
  PieChart,
  BarChart3,
  Users,
  DollarSign,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Printer,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { paymentAPI } from '../../services/paymentAPI';
import { courseAPI } from '../../services/courseAPI';
import {
  getChosenIntakeIds,
  getCourseOptions,
  getIntakeOptions,
  getIntakeRows,
  groupCollections
} from '../../utils/feeReportUtils';
import {
  formatCurrency,
  formatDate,
  getOwedByStatus
} from '../../utils/feeFormatter';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart as RePieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Label,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import ExportButtons from './ExportButtons';
import { outstandingReportExportConfig, feesDashboardExportConfig, comparisonExportConfig } from '../../utils/exportConfigs';
import PaymentHistoryTable from './PaymentHistoryTable';
import FeeReportSkeleton from './FeeReportSkeleton';
import IntakeCourseComparison from './IntakeCourseComparison';
import toast from 'react-hot-toast';
import { getPaymentAdmissionNumber } from '../../utils/admissionNumber';

// Chart colors
const CHART_COLORS = {
  mpesa: '#10b981',
  cooperative_bank: '#3b82f6',
  family_bank: '#8b5cf6',
  cash: '#f59e0b',
  bank_transfer: '#06b6d4',
  other: '#6b7280'
};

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
  const [expandedSections, setExpandedSections] = useState({
    summary: true,
    charts: true,
    details: true,
    payments: true
  });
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

  const handlePrint = () => {
    window.print();
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // Prepare chart data with proper colors
  const prepareMethodChartDataWithColors = (data) => {
    if (!data || !Array.isArray(data)) return [];
    return data.map(item => ({
      name: item.methodDisplay || item.method,
      value: item.total,
      method: item.method,
      color: CHART_COLORS[item.method] || '#6b7280'
    }));
  };

  const methodChartData = prepareMethodChartDataWithColors(paymentStats?.byMethod);
  const methodTotal = methodChartData.reduce((sum, item) => sum + item.value, 0);
  const trendData = groupCollections(paymentStats?.byDay, groupBy);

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

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="text-sm font-medium text-gray-900 mb-2">{label}</p>
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center justify-between text-xs mb-1">
              <span style={{ color: entry.color }}>{entry.name}:</span>
              <span className="font-medium ml-4">{formatCurrency(entry.value)}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const methodChart = (
    <ResponsiveContainer width="100%" height="100%">
      <RePieChart>
        <Pie
          data={methodChartData}
          cx="50%"
          cy="50%"
          innerRadius="48%"
          outerRadius="78%"
          paddingAngle={methodChartData.length > 1 ? 2 : 0}
          stroke={methodChartData.length > 1 ? '#fff' : 'none'}
          dataKey="value"
        >
          {methodChartData.map(entry => <Cell key={entry.method} fill={entry.color} />)}
          <Label value={formatCurrency(methodTotal)} position="center" className="text-lg font-bold" fill="#111827" />
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          formatter={(name, { payload }) => (
            <span className="text-sm text-gray-700">
              {name} {Math.round((payload.value / methodTotal) * 100)}%
            </span>
          )}
        />
      </RePieChart>
    </ResponsiveContainer>
  );

  const dateRangeOptions = [
    { value: 'all', label: 'All Time' },
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'Last 7 Days' },
    { value: 'month', label: 'Last 30 Days' },
    { value: 'quarter', label: 'Last 3 Months' },
    { value: 'year', label: 'Last Year' },
    { value: 'custom', label: 'Custom Range' }
  ];

  const reportTypes = [
    { id: 'collection', label: 'Collection Report' },
    { id: 'outstanding', label: 'Outstanding Report' },
    { id: 'comparison', label: 'Intakes & Courses' },
    { id: 'method', label: 'Payment Method Analysis' },
    { id: 'trend', label: 'Trend Analysis' }
  ];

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

  return (
    <>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/fees')}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                  <FileText className="w-8 h-8 mr-3 text-green-600" />
                  Fee Reports
                </h1>
                <p className="mt-2 text-gray-600">
                  Generate and analyze fee collection reports
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleRefresh}
                disabled={loading}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>

              <button
                onClick={handlePrint}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
              >
                <Printer className="w-4 h-4 mr-2" />
                Print
              </button>

              <ExportButtons
                data={currentExportData}
                config={currentConfig}
                filename={currentConfig.filename}
                period={exportPeriod}
                buttonStyle="default"
                buttonText="Export Report"
                customSummaryData={currentExportSummary}
              />
            </div>
          </div>
        </div>

        {/* Report Controls */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 basis-48 xl:basis-0 min-w-0">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Report Type
              </label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              >
                {reportTypes.map(type => (
                  <option key={type.id} value={type.id}>{type.label}</option>
                ))}
              </select>
            </div>

            <div className="flex-1 basis-48 xl:basis-0 min-w-0">
              <label htmlFor="report-course" className="block text-sm font-medium text-gray-700 mb-2">
                Course
              </label>
              <select
                id="report-course"
                value={course}
                onChange={(e) => handleCourseChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              >
                <option value="">All courses</option>
                {courseOptions.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>

            <div className="flex-1 basis-48 xl:basis-0 min-w-0">
              <label htmlFor="report-intake" className="block text-sm font-medium text-gray-700 mb-2">
                Intake
              </label>
              <select
                id="report-intake"
                value={intake}
                onChange={(e) => setIntake(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              >
                <option value="">All intakes</option>
                {intakeOptions.map(label => <option key={label} value={label}>{label}</option>)}
              </select>
            </div>

            <div className="flex-1 basis-48 xl:basis-0 min-w-0">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date Range
              </label>
              <select
                value={dateRange}
                onChange={(e) => handleDateRangeChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              >
                {dateRangeOptions.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>

            {(reportType === 'collection' || reportType === 'trend') && (
              <div className="flex-1 basis-48 xl:basis-0 min-w-0">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Group By
                </label>
                <select
                  value={groupBy}
                  onChange={(e) => setGroupBy(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                >
                  <option value="day">Day</option>
                  <option value="week">Week</option>
                  <option value="month">Month</option>
                </select>
              </div>
            )}
          </div>

          {dateRange === 'custom' && (
            <div className="flex flex-col md:flex-row md:items-end gap-4 mt-4">
              <div className="flex-1 min-w-0">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Date
                </label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
              </div>
              <div className="flex-1 min-w-0">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Date
                </label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleCustomDateApply}
                  className="px-4 py-2 border border-green-600 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors"
                >
                  Apply
                </button>
                <button
                  onClick={() => handleDateRangeChange('all')}
                  className="px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {isAboutStudents(reportType) && (
            <p className="mt-3 text-sm text-gray-500">
              The dates are when students enrolled. Payments made since then are all counted.
            </p>
          )}
        </div>

        {failedKey === reportKey && !isReady && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-10 text-center">
            <AlertCircle className="mx-auto h-10 w-10 text-red-500 mb-3" />
            <p className="text-gray-700 mb-4">This report could not be loaded.</p>
            <button
              onClick={loadReport}
              className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
            >
              Try again
            </button>
          </div>
        )}

        {!isReady && failedKey !== reportKey && <FeeReportSkeleton type={reportType} />}

        {/* Summary Section - Collection Report */}
        {reportType === 'collection' && paymentStats?.totalStats?.[0] && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
            <button
              onClick={() => toggleSection('summary')}
              className="w-full px-6 py-4 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center space-x-2">
                <DollarSign className="w-5 h-5 text-green-600" />
                <span className="font-medium text-gray-900">Collection Summary</span>
              </div>
              {expandedSections.summary ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>

            {expandedSections.summary && (
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                  <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-lg p-4">
                    <p className="text-sm text-purple-600 mb-1">Total Fees</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(exportSummary.totalFees)}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4">
                    <p className="text-sm text-green-600 mb-1">Total Collected</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(exportSummary.totalCollected)}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-lg p-4">
                    <p className="text-sm text-orange-600 mb-1">Outstanding Balance</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(exportSummary.outstandingBalance)}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg p-4">
                    <p className="text-sm text-blue-600 mb-1">Total Payments</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {exportSummary.totalPayments}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-4">
                    <p className="text-sm text-purple-600 mb-1">Collection Rate</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {Math.round(exportSummary.collectionRate)}%
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Collection Progress</span>
                    <span className="text-sm font-medium text-gray-900">
                      {formatCurrency(exportSummary.totalCollected)} / {formatCurrency(exportSummary.totalFees)} ({Math.round(exportSummary.collectionRate)}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className="h-3 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all duration-500"
                      style={{ width: `${Math.min(100, exportSummary.collectionRate)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Summary Section - Outstanding Report */}
        {reportType === 'outstanding' && outstandingReport?.summary && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
            <button
              onClick={() => toggleSection('summary')}
              className="w-full px-6 py-4 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-5 h-5 text-orange-600" />
                <span className="font-medium text-gray-900">Outstanding Summary</span>
              </div>
              {expandedSections.summary ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>

            {expandedSections.summary && (
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                  <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-lg p-4">
                    <p className="text-sm text-purple-600 mb-1">Total Fees</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(outstandingExportSummary.totalFees)}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4">
                    <p className="text-sm text-green-600 mb-1">Total Paid</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(outstandingExportSummary.totalPaid)}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-lg p-4">
                    <p className="text-sm text-orange-600 mb-1">Total Outstanding</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(outstandingExportSummary.totalOutstanding)}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-lg p-4">
                    <p className="text-sm text-yellow-600 mb-1">Students with Balance</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {outstandingExportSummary.studentsWithBalance}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4">
                    <p className="text-sm text-green-600 mb-1">Cleared</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {outstandingExportSummary.fullyPaidStudents}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-yellow-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-yellow-700">Balance</span>
                      <span className="text-lg font-bold text-yellow-700">
                        {outstandingReport.summary.partialCount || 0}
                      </span>
                    </div>
                  </div>
                  <div className="bg-red-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-red-700">Not paid</span>
                      <span className="text-lg font-bold text-red-700">
                        {outstandingReport.summary.unpaidCount || 0}
                      </span>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-700">Terminated</span>
                      <span className="text-lg font-bold text-gray-700">{terminated.count}</span>
                    </div>
                    <p className="text-xs text-gray-600">{formatCurrency(terminated.owed)} owed at the time</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-700">Discontinued</span>
                      <span className="text-lg font-bold text-gray-700">{discontinued.count}</span>
                    </div>
                    <p className="text-xs text-gray-600">{formatCurrency(discontinued.owed)} owed at the time</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Charts Section */}
        {isReady && reportType === 'comparison' && (
          <IntakeCourseComparison rows={comparisonRows} totalStudents={outstandingReport?.summary?.totalStudents} />
        )}

        {isReady && !isAboutStudents(reportType) && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
            <button
              onClick={() => toggleSection('charts')}
              className="w-full px-6 py-4 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-green-600" />
                <span className="font-medium text-gray-900">Analytics Charts</span>
              </div>
              {expandedSections.charts ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>

            {expandedSections.charts && (
              <div className="p-6">
                {methodChartData.length === 0 && (
                  <p className="py-12 text-center text-gray-500">No payments match what you chose</p>
                )}

                {reportType === 'method' && methodChartData.length > 0 && (
                  <div className="max-w-2xl mx-auto">
                    <h4 className="text-base font-medium text-gray-700 mb-2 flex items-center justify-center">
                      <PieChart className="w-4 h-4 mr-2 text-green-600" />
                      Payment Methods
                    </h4>
                    <div className="h-80 sm:h-[26rem]">{methodChart}</div>
                  </div>
                )}

                {reportType !== 'method' && methodChartData.length > 0 && (
                <>
                <div className="flex space-x-2 mb-6">
                  <button
                    onClick={() => setChartType('line')}
                    className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                      chartType === 'line'
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Line Chart
                  </button>
                  <button
                    onClick={() => setChartType('bar')}
                    className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                      chartType === 'bar'
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Bar Chart
                  </button>
                  <button
                    onClick={() => setChartType('area')}
                    className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                      chartType === 'area'
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Area Chart
                  </button>
                </div>

                <div className="flex flex-col lg:flex-row gap-6">
                  <div className="lg:w-1/3">
                    <h4 className="text-sm font-medium text-gray-700 mb-4 flex items-center">
                      <PieChart className="w-4 h-4 mr-2 text-green-600" />
                      Payment Methods
                    </h4>
                    <div className="h-80">{methodChart}</div>
                  </div>

                  <div className="lg:w-2/3 h-96">
                    {trendData.length > 0 && (
                      <>
                        <h4 className="text-sm font-medium text-gray-700 mb-4 flex items-center">
                          <TrendingUp className="w-4 h-4 mr-2 text-green-600" />
                          {groupBy === 'day' ? 'Daily' : groupBy === 'week' ? 'Weekly' : 'Monthly'} Collection Trend
                        </h4>
                        <ResponsiveContainer width="100%" height={340}>
                          {chartType === 'line' && (
                            <LineChart data={trendData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                              <YAxis tick={{ fontSize: 12 }} />
                              <Tooltip content={<CustomTooltip />} />
                              <Legend />
                              <Line type="monotone" dataKey="total" name="Amount" stroke="#10b981" strokeWidth={2} />
                            </LineChart>
                          )}
                          {chartType === 'bar' && (
                            <BarChart data={trendData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                              <YAxis tick={{ fontSize: 12 }} />
                              <Tooltip content={<CustomTooltip />} />
                              <Bar dataKey="total" name="Amount" fill="#10b981" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          )}
                          {chartType === 'area' && (
                            <AreaChart data={trendData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                              <YAxis tick={{ fontSize: 12 }} />
                              <Tooltip content={<CustomTooltip />} />
                              <Area type="monotone" dataKey="total" name="Amount" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                            </AreaChart>
                          )}
                        </ResponsiveContainer>
                      </>
                    )}
                  </div>
                </div>
                </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Payments List - Below Charts */}
        {reportType === 'collection' && payments.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
            <button
              onClick={() => toggleSection('payments')}
              className="w-full px-6 py-4 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-green-600" />
                <span className="font-medium text-gray-900">Payment Records</span>
                <span className="ml-2 text-sm text-gray-500">({payments.length} records)</span>
              </div>
              {expandedSections.payments ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>

            {expandedSections.payments && (
              <div className="p-6">
                <PaymentHistoryTable
                  payments={payments}
                  showActions={false}
                  showCourseInfo={true}
                  showStudentInfo={true}
                />
              </div>
            )}
          </div>
        )}

        {/* Outstanding Students Table */}
        {isReady && reportType === 'outstanding' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <button
              onClick={() => toggleSection('details')}
              className="w-full px-6 py-4 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center space-x-2">
                <Users className="w-5 h-5 text-orange-600" />
                <span className="font-medium text-gray-900">Outstanding Students</span>
                <span className="ml-2 text-sm text-gray-500">({outstandingStudents.length} with balance)</span>
              </div>
              {expandedSections.details ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>

            {expandedSections.details && (
              <div className="p-6">
                {outstandingStudents.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Admission No.</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course(s)</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total Fees</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Paid</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Balance</th>
                          <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Progress</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {outstandingStudents.map((student, index) => (
                          <tr key={index} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {student.studentName}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-blue-600 font-semibold">
                              {student.admissionNumber}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {student.phone || 'N/A'}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-600 max-w-xs">
                              {student.courses?.map(c => `${c.courseName} (${c.courseCode})`).join(', ') || 'N/A'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-gray-900">
                              {formatCurrency(student.totalFees)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-green-600">
                              {formatCurrency(student.totalPaid)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-orange-600">
                              {formatCurrency(student.totalBalance)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center justify-center space-x-2">
                                <span className={`text-sm font-medium ${
                                  student.paymentPercentage >= 75 ? 'text-green-600' :
                                  student.paymentPercentage >= 50 ? 'text-yellow-600' :
                                  'text-red-600'
                                }`}>
                                  {student.paymentPercentage}%
                                </span>
                                <div className="w-16 bg-gray-200 rounded-full h-1.5">
                                  <div
                                    className={`h-1.5 rounded-full ${
                                      student.paymentPercentage >= 75 ? 'bg-green-500' :
                                      student.paymentPercentage >= 50 ? 'bg-yellow-500' :
                                      'bg-red-500'
                                    }`}
                                    style={{ width: `${Math.min(100, student.paymentPercentage)}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-3" />
                    <p className="text-gray-600 text-lg font-medium">
                      {outstandingReport?.students?.length ? 'All students are fully paid!' : 'No students match what you chose'}
                    </p>
                    <p className="text-gray-500 text-sm mt-1">No outstanding balances to display.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        
        {/* Fully Paid Students Info */}
        {reportType === 'outstanding' && fullyPaidStudents.length > 0 && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="text-sm text-green-700">
                  <strong>{fullyPaidStudents.length}</strong> student{fullyPaidStudents.length > 1 ? 's' : ''} cleared
                </span>
              </div>
              <span className="text-xs text-green-600">
                These students have cleared all their fees
              </span>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default FeeReports;