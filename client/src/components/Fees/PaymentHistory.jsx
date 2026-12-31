// src/components/Fees/PaymentHistory.jsx
// Every payment recorded, to search, narrow down and export.

import React, { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Calculator, Landmark, Receipt, TrendingUp } from 'lucide-react';
import { paymentAPI } from '../../services/paymentAPI';
import { formatCurrency, getPaymentMethodInfo } from '../../utils/feeFormatter';
import { getPaymentAdmissionNumber } from '../../utils/admissionNumber';
import { paymentHistoryExportConfig } from '../../utils/exportConfigs';
import { PAYMENT_PURPOSES } from '../../utils/payments';
import { toDateField } from '../../utils/pastRecords';
import { CARD, INPUT, PAGE, SELECT } from '../../utils/feesStyles';
import { useSection } from '../../utils/useSection';
import Figure from '../Dashboard/Figure';
import ExportButtons from './ExportButtons';
import { LoadFailed, PageHeader, PageOutline, PayButton, RefreshButton, SearchBox } from './FeesKit';
import PaymentHistoryTable from './PaymentHistoryTable';

const NO_FILTERS = { search: '', method: '', purpose: '', status: 'completed', from: '', to: '' };
const METHODS = ['mpesa', 'cooperative_bank', 'family_bank', 'bank_transfer', 'cash', 'other'];
const BANKS = ['cooperative_bank', 'family_bank', 'bank_transfer'];
const STATUSES = { completed: 'Completed', pending: 'Pending', failed: 'Failed', refunded: 'Refunded' };

const EXPORT_CONFIG = {
  ...paymentHistoryExportConfig,
  columns: [
    { header: 'Date', accessor: 'paymentDate', width: 12, type: 'date' },
    { header: 'Receipt #', accessor: 'receiptNumber', width: 12 },
    { header: 'Student Name', accessor: 'studentName', width: 20 },
    { header: 'Admission No.', accessor: 'admissionNumber', width: 15 },
    { header: 'Course Name', accessor: 'courseName', width: 25 },
    { header: 'Course Code', accessor: 'courseCode', width: 10 },
    { header: 'Amount (KSh)', accessor: 'amount', width: 12, type: 'currency' },
    { header: 'Payment Method', accessor: 'paymentMethod', width: 12 },
    { header: 'Transaction ID', accessor: 'transactionId', width: 15 },
    { header: 'Payer Name', accessor: 'payerName', width: 20 },
    { header: 'Payer Relationship', accessor: 'payerRelationship', width: 12 },
    { header: 'Purpose', accessor: 'paymentPurpose', width: 15 },
    { header: 'Status', accessor: 'status', width: 10 },
    { header: 'Payer Contact', accessor: 'payerContact', optional: true },
    { header: 'Recorded By', accessor: 'recordedBy', optional: true },
    { header: 'Recorded On', accessor: 'recordedAt', type: 'date', optional: true }
  ]
};

const toExportRow = (payment) => ({
  paymentDate: payment.paymentDate,
  receiptNumber: payment.receiptNumber || 'N/A',
  studentName: payment.student?.user?.name || 'N/A',
  admissionNumber: getPaymentAdmissionNumber(payment),
  courseName: payment.course?.name || 'N/A',
  courseCode: payment.course?.courseCode || 'N/A',
  amount: payment.amount,
  paymentMethod: getPaymentMethodInfo(payment.paymentMethod).label,
  transactionId: payment.transactionId || 'N/A',
  payerName: payment.payerName || 'N/A',
  payerRelationship: payment.payerRelationshipDisplay || payment.payerRelationship || 'N/A',
  payerContact: payment.payerContact || 'N/A',
  paymentPurpose: PAYMENT_PURPOSES[payment.paymentFor] || 'N/A',
  status: payment.status,
  recordedBy: payment.recordedBy?.name || 'System',
  recordedAt: payment.createdAt
});

const matches = (payment, { search, method, purpose, status, from, to }) => {
  const day = toDateField(payment.paymentDate);
  if (method && payment.paymentMethod !== method) return false;
  if (purpose && payment.paymentFor !== purpose) return false;
  if (status && payment.status !== status) return false;
  if ((from && day < from) || (to && day > to)) return false;
  const words = search.trim().toLowerCase();
  return !words || [
    payment.student?.user?.name, getPaymentAdmissionNumber(payment), payment.receiptNumber, payment.transactionId,
    payment.paymentReference, payment.payerName, payment.course?.name
  ].some(value => value?.toLowerCase().includes(words));
};

const PaymentHistory = () => {
  const navigate = useNavigate();
  const [filters, setFilters] = useState(NO_FILTERS);
  const load = useCallback(
    () => paymentAPI.getPayments({ limit: 5000, status: 'all' }).then(response => response.data.data),
    []
  );
  const { data, failed, loading, reload } = useSection(load);

  const payments = useMemo(() => (data || []).filter(payment => matches(payment, filters)), [data, filters]);
  const total = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const average = payments.length ? Math.round(total / payments.length) : 0;
  const count = (methods) => payments.filter(payment => methods.includes(payment.paymentMethod)).length;
  const [mpesaCount, bankCount, cashCount] = [['mpesa'], BANKS, ['cash']].map(count);
  const isFiltered = Object.keys(NO_FILTERS).some(key => filters[key] !== NO_FILTERS[key]);

  const choose = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });

  return (
    <div className={PAGE}>
      <PageHeader title="Payment history" note="Every payment recorded, latest first" onBack={() => navigate('/fees')}>
        <RefreshButton onClick={reload} isLoading={loading} />
        <ExportButtons
          data={payments.map(toExportRow)} config={EXPORT_CONFIG} filename="payment_history_report" disabled={!data}
          customSummaryData={{ totalTransactions: payments.length, totalAmount: total, averageAmount: average, mpesaCount, bankCount, cashCount }}
        />
        <PayButton onClick={() => navigate('/fees/record-payment')} />
      </PageHeader>

      {failed ? <LoadFailed onRetry={reload}>The payments could not be loaded.</LoadFailed>
        : !data ? <PageOutline label="payments" /> : (
          <>
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
              <Figure isMain label={isFiltered ? 'Collected in this list' : 'Collected'} icon={TrendingUp} value={formatCurrency(total)}
                note={isFiltered ? 'From the payments that match' : 'Since the first payment'} />
              <Figure label="Payments" icon={Receipt} color="bg-violet-50 text-violet-700" value={payments.length.toLocaleString()}
                note={isFiltered ? `Of ${data.length.toLocaleString()} recorded` : 'Recorded so far'} />
              <Figure label="Average payment" icon={Calculator} color="bg-emerald-50 text-emerald-700" value={formatCurrency(average)}
                note={payments.length ? `Largest ${formatCurrency(Math.max(...payments.map(payment => payment.amount)))}` : 'No payments'} />
              <Figure label="Paid by M-Pesa" icon={Landmark} color="bg-orange-50 text-orange-700" value={mpesaCount.toLocaleString()}
                note={`Bank ${bankCount.toLocaleString()} · Cash ${cashCount.toLocaleString()}`} />
            </div>

            <section className={`${CARD} overflow-hidden transition-opacity ${loading ? 'opacity-60' : ''}`} aria-label="Payments">
              <div className="p-5 flex flex-wrap items-center gap-2">
                <SearchBox
                  value={filters.search} onChange={search => setFilters({ ...filters, search })}
                  placeholder="Search name, receipt or code" className="w-full lg:w-72"
                />
                <select aria-label="Payment method" value={filters.method} onChange={choose('method')} className={`${SELECT} flex-1 sm:flex-none`}>
                  <option value="">All methods</option>
                  {METHODS.map(method => <option key={method} value={method}>{getPaymentMethodInfo(method).label}</option>)}
                </select>
                <select aria-label="What it was for" value={filters.purpose} onChange={choose('purpose')} className={`${SELECT} flex-1 sm:flex-none`}>
                  <option value="">All purposes</option>
                  {Object.entries(PAYMENT_PURPOSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <select aria-label="Status" value={filters.status} onChange={choose('status')} className={`${SELECT} flex-1 sm:flex-none`}>
                  {Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  <option value="">All statuses</option>
                </select>
                <div className="flex w-full sm:w-auto items-center gap-2 text-sm text-gray-500">
                  <input type="date" aria-label="From date" value={filters.from} max={filters.to || undefined} onChange={choose('from')} className={`${INPUT} min-w-0 flex-1 !px-2 sm:!px-3`} />
                  to
                  <input type="date" aria-label="To date" value={filters.to} min={filters.from || undefined} onChange={choose('to')} className={`${INPUT} min-w-0 flex-1 !px-2 sm:!px-3`} />
                </div>
                {isFiltered && (
                  <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-10 px-2 text-sm font-medium text-blue-600 hover:text-blue-800">
                    Clear
                  </button>
                )}
              </div>
              <PaymentHistoryTable payments={payments} emptyText={isFiltered ? 'No payments match what you chose' : 'No payments yet'} />
            </section>
          </>
        )}
    </div>
  );
};

export default PaymentHistory;
