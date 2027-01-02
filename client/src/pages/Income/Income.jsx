// src/pages/Income/Income.jsx
// Every income record, and a report of where the money came from. What is chosen
// is kept in the address, so the links in the menu open the right view.

import React, { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import toast from 'react-hot-toast';
import { Calculator, Edit, Eye, Hash, Landmark, Plus, Trash2, TrendingUp } from 'lucide-react';
import RangePicker from '../../components/Attendance/RangePicker';
import { Badge, ConfirmDelete, Empty, Figures, ServerPager, Tabs } from '../../components/Common/PageKit';
import Figure from '../../components/Dashboard/Figure';
import ExportButtons from '../../components/Fees/ExportButtons';
import { LoadFailed, PageHeader, RowsOutline, SearchBox, SortHeading } from '../../components/Fees/FeesKit';
import { Filter, MoneyCell } from '../../components/Money/MoneyKit';
import MoneyReport from '../../components/Money/MoneyReport';
import { getErrorMessage } from '../../services/courseListAPI';
import { incomeAPI } from '../../services/incomeAPI';
import { BLUE } from '../../utils/chartColors';
import { nameDay } from '../../utils/days';
import { formatCurrency } from '../../utils/feeFormatter';
import { CARD, ICON_BUTTON, PAGE, PRIMARY, SECONDARY, TABLE, TD, TH } from '../../utils/feesStyles';
import { getIncomeStatus, getMethod, getPayer, getSource, INCOME_STATUSES, RANGES, SOURCES } from '../../utils/money';
import { useServerList } from '../../utils/useServerList';

const GIFTS = 'grant,donation';
const SOURCE_OPTIONS = [...SOURCES.map(({ key, label }) => [key, label]), [GIFTS, 'Grants and donations']];
const NO_DATES = { startDate: '', endDate: '' };
const TITLES = {
  director_investment: ['Director investments', 'Shares, loans and gifts from directors'],
  [GIFTS]: ['Grants and donations', 'Money given to the college']
};

const exportConfig = {
  title: 'Income Report',
  columns: [
    { header: 'Date', accessor: 'incomeDate', type: 'date' },
    { header: 'Number', accessor: 'transactionNumber' },
    { header: 'From', accessor: 'payer' },
    { header: 'Source', accessor: 'source' },
    { header: 'Amount (KSh)', accessor: 'amount', type: 'currency' },
    { header: 'Paid by', accessor: 'method' },
    { header: 'Reference', accessor: 'reference' },
    { header: 'Status', accessor: 'statusLabel' },
    { header: 'Description', accessor: 'description', optional: true }
  ],
  summaryFields: [{ label: 'Received', value: 'received', format: 'currency' }]
};

/** Fees follow the student's payment, and money matched to an expense stays as it is */
const canChange = (income) => income.sourceType !== 'fees' && !income.allocatedAmount;

const Row = ({ income, onDelete }) => (
  <tr className="hover:bg-gray-50">
    <td className={`${TD} pl-5 whitespace-nowrap text-gray-700`}>{nameDay(income.incomeDate)}</td>
    <td className={`${TD} min-w-52`}>
      <Link to={`/income/${income._id}`} className="font-medium text-gray-900 hover:text-blue-700 hover:underline">{getPayer(income)}</Link>
      <span className="block text-xs text-gray-500">{getSource(income.sourceType)}{income.courseId?.name && ` · ${income.courseId.name}`}</span>
    </td>
    <td className={`${TD} text-gray-700`}>
      {getMethod(income.paymentMethod)}
      {income.reference && <span className="block text-xs text-gray-500">{income.reference}</span>}
    </td>
    <MoneyCell className="font-semibold text-gray-900">{formatCurrency(income.amount)}</MoneyCell>
    <td className={TD}><Badge {...getIncomeStatus(income.status)} /></td>
    <td className={`${TD} text-right whitespace-nowrap`}>
      <Link to={`/income/${income._id}`} aria-label={`Open ${income.transactionNumber}`} title="Open" className={ICON_BUTTON}><Eye className="w-4 h-4" /></Link>
      {canChange(income) && (
        <>
          <Link to={`/income/edit/${income._id}`} aria-label={`Edit ${income.transactionNumber}`} title="Edit" className={ICON_BUTTON}><Edit className="w-4 h-4" /></Link>
          <button type="button" onClick={() => onDelete(income)} aria-label={`Delete ${income.transactionNumber}`} title="Delete" className={ICON_BUTTON}>
            <Trash2 className="w-4 h-4" />
          </button>
        </>
      )}
    </td>
  </tr>
);

const IncomeList = ({ sourceType, onSource }) => {
  const [typed, setTyped] = useState('');
  const [status, setStatus] = useState('');
  const [dates, setDates] = useState(NO_DATES);
  const [sort, setSort] = useState({ key: 'incomeDate', isDown: true });
  const [deleting, setDeleting] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  const filters = { sourceType, status, ...dates, sortBy: sort.key, sortOrder: sort.isDown ? 'desc' : 'asc' };
  const { rows, answer, pagination, isReady, failed, loading, reload, search, onPage } = useServerList(incomeAPI.getIncome, typed, filters);
  const isFiltered = Boolean(search || sourceType || status || dates.startDate);

  // Everything that matches, not only the page on screen
  const loadExport = async () => {
    const { data } = await incomeAPI.getIncome({ ...filters, search, limit: Math.max(1, pagination.results) });
    return {
      data: data.data.map(income => ({
        ...income, payer: getPayer(income), source: getSource(income.sourceType),
        method: getMethod(income.paymentMethod), statusLabel: getIncomeStatus(income.status).label
      })),
      summary: data.summary
    };
  };

  const handleDelete = async () => {
    setIsBusy(true);
    try {
      await incomeAPI.remove(deleting._id);
      toast.success('Income deleted');
      setDeleting(null);
      reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
    setIsBusy(false);
  };

  if (failed) return <LoadFailed onRetry={reload}>The income could not be loaded.</LoadFailed>;
  return (
    <section className={`${CARD} overflow-hidden`} aria-label="Income" aria-busy={loading}>
      <div className="p-5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2 justify-between">
          <SearchBox value={typed} onChange={setTyped} placeholder="Search name, number or reference" className="w-full sm:max-w-96" />
          <ExportButtons loadData={loadExport} config={exportConfig} filename="income" disabled={!pagination.results} />
        </div>
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center gap-2">
          <Filter label="All sources" value={sourceType} onChange={onSource} options={SOURCE_OPTIONS} />
          <Filter label="All statuses" value={status} onChange={setStatus} options={INCOME_STATUSES} />
          <RangePicker onChange={setDates} start="any" ranges={RANGES} />
          {isReady && <p className="sm:ml-auto text-sm text-gray-600">Received <strong className="text-gray-900">{formatCurrency(answer.summary.received)}</strong></p>}
        </div>
      </div>
      {!isReady ? <RowsOutline /> : rows.length ? (
        <div className={loading ? 'opacity-60' : ''}>
          <div className="relative overflow-x-auto">
            <table className={TABLE}>
              <thead className="border-y border-gray-100 bg-gray-50">
                <tr>
                  <SortHeading label="Date" field="incomeDate" sort={sort} onSort={setSort} className="pl-5" />
                  <th scope="col" className={TH}>From</th>
                  <th scope="col" className={TH}>Paid by</th>
                  <SortHeading label="Amount" field="amount" sort={sort} onSort={setSort} isRight />
                  <th scope="col" className={TH}>Status</th>
                  <th scope="col" className={TH}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map(income => <Row key={income._id} income={income} onDelete={setDeleting} />)}
              </tbody>
            </table>
          </div>
          <ServerPager pagination={pagination} onPage={onPage} noun="records" />
        </div>
      ) : (
        <Empty icon={TrendingUp} title={isFiltered ? 'No income matches' : 'No income yet'}>
          {isFiltered ? 'Try another name, source or date.' : 'Fees appear here on their own. Record anything else yourself.'}
        </Empty>
      )}

      {deleting && (
        <ConfirmDelete title="Delete income" isBusy={isBusy} onCancel={() => setDeleting(null)} onConfirm={handleDelete}>
          <p>Delete {formatCurrency(deleting.amount)} from <strong>{getPayer(deleting)}</strong> on {nameDay(deleting.incomeDate)}? This cannot be undone.</p>
        </ConfirmDelete>
      )}
    </section>
  );
};

const getSourceRows = ({ bySource }) => bySource.map(row => ({ ...row, name: getSource(row.key) }));

const Income = () => {
  const [params, setParams] = useSearchParams();
  const sourceType = params.get('sourceType') || '';
  const tab = params.get('tab') === 'reports' ? 'reports' : 'list';
  const load = useCallback(async (range) => (await incomeAPI.getStats({ ...range, sourceType })).data.data, [sourceType]);
  const show = (next) => setParams(
    Object.fromEntries(Object.entries({ sourceType, tab, ...next }).filter(([, value]) => value && value !== 'list')), { replace: true }
  );
  const [title, note] = TITLES[sourceType] || ['Income', 'Fees and everything else the college receives'];

  return (
    <div className={PAGE}>
      <PageHeader title={title} note={note}>
        {sourceType && <button type="button" onClick={() => show({ sourceType: '' })} className={SECONDARY}>Show all income</button>}
        <Link to="/income/record" className={PRIMARY}><Plus className="w-4 h-4 mr-2" />Record income</Link>
      </PageHeader>
      <Tabs label="Parts of the page" active={tab} onChange={key => show({ tab: key })} tabs={[['list', 'All records'], ['reports', 'Reports']]} />
      {tab === 'list' ? <IncomeList sourceType={sourceType} onSource={source => show({ sourceType: source })} /> : (
        <MoneyReport
          load={load} getRows={getSourceRows} color={BLUE} label="Received"
          columnsTitle="Money received each month" sharesTitle="Where it came from" empty="Nothing was received in this period"
          renderFigures={({ data, figure }) => (
            <Figures count={4}>
              <Figure isMain icon={TrendingUp} label="Received" value={formatCurrency(data?.total)} note="In this period" {...figure} />
              <Figure icon={Landmark} color="bg-violet-50 text-violet-700" label="From directors" value={formatCurrency(data?.capital)} note="Shares and loans, not earned" {...figure} />
              <Figure icon={Hash} color="bg-blue-50 text-blue-700" label="Records" value={data?.count.toLocaleString()} note="Times money came in" {...figure} />
              <Figure icon={Calculator} color="bg-emerald-50 text-emerald-700" label="Average" value={formatCurrency(data?.average)} note="Each time" {...figure} />
            </Figures>
          )}
        />
      )}
    </div>
  );
};

export default Income;
