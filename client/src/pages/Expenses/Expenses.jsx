// src/pages/Expenses/Expenses.jsx
// Every expense, and a report of where the money went.

import React, { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import toast from 'react-hot-toast';
import { Calculator, CreditCard, Edit, Eye, FilePen, FolderTree, Hash, Hourglass, Plus, Receipt, Trash2 } from 'lucide-react';
import RangePicker from '../../components/Attendance/RangePicker';
import { Badge, ConfirmDelete, Empty, Figures, ServerPager, Tabs } from '../../components/Common/PageKit';
import Figure from '../../components/Dashboard/Figure';
import ExportButtons from '../../components/Fees/ExportButtons';
import { LoadFailed, PageHeader, RowsOutline, SearchBox, SortHeading } from '../../components/Fees/FeesKit';
import { Filter, MoneyCell } from '../../components/Money/MoneyKit';
import MoneyReport from '../../components/Money/MoneyReport';
import { getErrorMessage } from '../../services/courseListAPI';
import { expenseAPI } from '../../services/expenseAPI';
import { ORANGE } from '../../utils/chartColors';
import { nameDay } from '../../utils/days';
import { formatCurrency } from '../../utils/feeFormatter';
import { CARD, ICON_BUTTON, PAGE, PRIMARY, SECONDARY, TABLE, TD, TH } from '../../utils/feesStyles';
import { EXPENSE_STATUSES, getExpenseStatus, getMethod, RANGES } from '../../utils/money';
import { useSection } from '../../utils/useSection';
import { useServerList } from '../../utils/useServerList';

const NO_DATES = { startDate: '', endDate: '' };

const exportConfig = {
  title: 'Expenses Report',
  columns: [
    { header: 'Date', accessor: 'expenseDate', type: 'date' },
    { header: 'Number', accessor: 'expenseNumber' },
    { header: 'Paid to', accessor: 'vendor' },
    { header: 'What it was for', accessor: 'description' },
    { header: 'Categories', accessor: 'categories' },
    { header: 'Total (KSh)', accessor: 'totalAmount', type: 'currency' },
    { header: 'Status', accessor: 'statusLabel' },
    { header: 'Paid on', accessor: 'paymentDate', type: 'date' },
    { header: 'Paid by', accessor: 'method', optional: true }
  ],
  summaryFields: [{ label: 'Approved or paid', value: 'spent', format: 'currency' }]
};

const getCategories = (expense) => [...new Set(expense.items.map(item => item.category?.name || 'Unknown category'))].join(', ');
const plural = (count) => `${(count || 0).toLocaleString()} ${count === 1 ? 'expense' : 'expenses'}`;

const loadStats = async () => (await expenseAPI.getStats()).data.data;
const loadCategories = async () => (await expenseAPI.getCategories()).data.data;
const loadReport = async (range) => (await expenseAPI.getStats(range)).data.data;
const getShares = ({ byCategory }) => byCategory;

const Row = ({ expense, onDelete }) => (
  <tr className="hover:bg-gray-50">
    <td className={`${TD} pl-5 whitespace-nowrap text-gray-700`}>{nameDay(expense.expenseDate)}</td>
    <td className={`${TD} min-w-52`}>
      <Link to={`/expenses/${expense._id}`} className="font-medium text-gray-900 hover:text-blue-700 hover:underline">{expense.vendor}</Link>
      <span className="block text-xs text-gray-500">{expense.description}</span>
    </td>
    <td className={`${TD} text-gray-700 min-w-40`}>{getCategories(expense)}</td>
    <MoneyCell className="font-semibold text-gray-900">{formatCurrency(expense.totalAmount)}</MoneyCell>
    <td className={TD}><Badge {...getExpenseStatus(expense.status)} /></td>
    <td className={`${TD} text-right whitespace-nowrap`}>
      <Link to={`/expenses/${expense._id}`} aria-label={`Open ${expense.expenseNumber}`} title="Open" className={ICON_BUTTON}><Eye className="w-4 h-4" /></Link>
      {['draft', 'pending'].includes(expense.status) && (
        <Link to={`/expenses/edit/${expense._id}`} aria-label={`Edit ${expense.expenseNumber}`} title="Edit" className={ICON_BUTTON}><Edit className="w-4 h-4" /></Link>
      )}
      {expense.status !== 'paid' && (
        <button type="button" onClick={() => onDelete(expense)} aria-label={`Delete ${expense.expenseNumber}`} title="Delete" className={ICON_BUTTON}>
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </td>
  </tr>
);

const ExpenseList = () => {
  const [typed, setTyped] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [dates, setDates] = useState(NO_DATES);
  const [sort, setSort] = useState({ key: 'expenseDate', isDown: true });
  const [deleting, setDeleting] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  const stats = useSection(loadStats);
  const { data: categories } = useSection(loadCategories);
  const filters = { status, category, ...dates, sortBy: sort.key, sortOrder: sort.isDown ? 'desc' : 'asc' };
  const { rows, answer, pagination, isReady, failed, loading, reload, search, onPage } = useServerList(expenseAPI.getExpenses, typed, filters);
  const isFiltered = Boolean(search || status || category || dates.startDate);
  const steps = stats.data?.steps;
  const figure = { isReady: Boolean(steps), failed: stats.failed };

  const loadExport = async () => {
    const { data } = await expenseAPI.getExpenses({ ...filters, search, limit: Math.max(1, pagination.results) });
    return {
      data: data.data.map(expense => ({
        ...expense, categories: getCategories(expense), statusLabel: getExpenseStatus(expense.status).label, method: getMethod(expense.paymentMethod)
      })),
      summary: data.summary
    };
  };

  const handleDelete = async () => {
    setIsBusy(true);
    try {
      await expenseAPI.remove(deleting._id);
      toast.success('Expense deleted');
      setDeleting(null);
      reload();
      stats.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
    setIsBusy(false);
  };

  return (
    <>
      <Figures count={4}>
        <Figure isMain icon={Receipt} label="Spent so far" value={formatCurrency(stats.data?.total)} note={`${plural(stats.data?.count)}, approved or paid`} {...figure} />
        <Figure icon={Hourglass} color="bg-orange-50 text-orange-700" label="To approve" value={formatCurrency(steps?.pending.total)} note={plural(steps?.pending.count)} {...figure} />
        <Figure icon={CreditCard} color="bg-blue-50 text-blue-700" label="To pay" value={formatCurrency(steps?.approved.total)} note={plural(steps?.approved.count)} {...figure} />
        <Figure icon={FilePen} color="bg-gray-100 text-gray-600" label="Drafts" value={formatCurrency(steps?.draft.total)} note={plural(steps?.draft.count)} {...figure} />
      </Figures>

      {failed ? <LoadFailed onRetry={reload}>The expenses could not be loaded.</LoadFailed> : (
        <section className={`${CARD} overflow-hidden`} aria-label="Expenses" aria-busy={loading}>
          <div className="p-5 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2 justify-between">
              <SearchBox value={typed} onChange={setTyped} placeholder="Search who was paid, item or number" className="w-full sm:max-w-96" />
              <ExportButtons loadData={loadExport} config={exportConfig} filename="expenses" disabled={!pagination.results} />
            </div>
            <div className="grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center gap-2">
              <Filter label="All categories" value={category} onChange={setCategory} options={(categories || []).map(({ _id, name, depth }) => [_id, `${'\u2003'.repeat(depth)}${name}`])} />
              <Filter label="All statuses" value={status} onChange={setStatus} options={EXPENSE_STATUSES} />
              <RangePicker onChange={setDates} start="any" ranges={RANGES} />
              {isReady && <p className="sm:ml-auto text-sm text-gray-600">Spent <strong className="text-gray-900">{formatCurrency(answer.summary.spent)}</strong></p>}
            </div>
          </div>
          {!isReady ? <RowsOutline /> : rows.length ? (
            <div className={loading ? 'opacity-60' : ''}>
              <div className="relative overflow-x-auto">
                <table className={TABLE}>
                  <thead className="border-y border-gray-100 bg-gray-50">
                    <tr>
                      <SortHeading label="Date" field="expenseDate" sort={sort} onSort={setSort} className="pl-5" />
                      <SortHeading label="Paid to" field="vendor" sort={sort} onSort={setSort} />
                      <th scope="col" className={TH}>Category</th>
                      <SortHeading label="Total" field="totalAmount" sort={sort} onSort={setSort} isRight />
                      <th scope="col" className={TH}>Status</th>
                      <th scope="col" className={TH}><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {rows.map(expense => <Row key={expense._id} expense={expense} onDelete={setDeleting} />)}
                  </tbody>
                </table>
              </div>
              <ServerPager pagination={pagination} onPage={onPage} noun="expenses" />
            </div>
          ) : (
            <Empty icon={Receipt} title={isFiltered ? 'No expenses match' : 'No expenses yet'}>
              {isFiltered ? 'Try another name, category or date.' : 'Record the first one to begin.'}
            </Empty>
          )}
        </section>
      )}

      {deleting && (
        <ConfirmDelete title="Delete expense" isBusy={isBusy} onCancel={() => setDeleting(null)} onConfirm={handleDelete}>
          <p>Delete {formatCurrency(deleting.totalAmount)} to <strong>{deleting.vendor}</strong> on {nameDay(deleting.expenseDate)}? This cannot be undone.</p>
        </ConfirmDelete>
      )}
    </>
  );
};

const Expenses = () => {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'reports' ? 'reports' : 'list';
  const show = useCallback((key) => setParams(key === 'list' ? {} : { tab: key }, { replace: true }), [setParams]);

  return (
    <div className={PAGE}>
      <PageHeader title="Expenses" note="What the college spends, from request to payment">
        <Link to="/expenses/categories" className={SECONDARY}><FolderTree className="w-4 h-4 mr-2" />Categories and budgets</Link>
        <Link to="/expenses/add" className={PRIMARY}><Plus className="w-4 h-4 mr-2" />Record expense</Link>
      </PageHeader>
      <Tabs label="Parts of the page" active={tab} onChange={show} tabs={[['list', 'All expenses'], ['reports', 'Reports']]} />
      {tab === 'list' ? <ExpenseList /> : (
        <MoneyReport
          load={loadReport} getRows={getShares} color={ORANGE} label="Spent"
          columnsTitle="Money spent each month" sharesTitle="Where it went" empty="Nothing was spent in this period"
          renderFigures={({ data, figure }) => (
            <Figures count={3}>
              <Figure isMain icon={Receipt} label="Spent" value={formatCurrency(data?.total)} note="Approved or paid, in this period" {...figure} />
              <Figure icon={Hash} color="bg-blue-50 text-blue-700" label="Expenses" value={data?.count.toLocaleString()} note="Approved or paid" {...figure} />
              <Figure icon={Calculator} color="bg-emerald-50 text-emerald-700" label="Average" value={formatCurrency(data?.average)} note="Each expense" {...figure} />
            </Figures>
          )}
        />
      )}
    </div>
  );
};

export default Expenses;
