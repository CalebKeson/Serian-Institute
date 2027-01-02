// src/pages/Reports/BudgetVsActual.jsx
// What each category was meant to cost, beside what it did cost.

import React, { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { FolderTree, PiggyBank, Receipt, Scale, TriangleAlert } from 'lucide-react';
import { Card, Empty, Figures } from '../../components/Common/PageKit';
import Figure from '../../components/Dashboard/Figure';
import ExportButtons from '../../components/Fees/ExportButtons';
import { LoadFailed, PageHeader, RefreshButton, RowsOutline } from '../../components/Fees/FeesKit';
import BudgetTable from '../../components/Money/BudgetTable';
import { PrintButton } from '../../components/Money/MoneyKit';
import { financialAPI } from '../../services/financialAPI';
import { PAGE, SECONDARY, SELECT } from '../../utils/feesStyles';
import { formatMoney, getStanding } from '../../utils/money';
import { useSection } from '../../utils/useSection';
import { YEARS } from '../../utils/years';

const two = (month) => String(month).padStart(2, '0');
const PERIODS = [
  ['01-12', 'The whole year'],
  ...[1, 4, 7, 10].map((month, i) => [`${two(month)}-${two(month + 2)}`, `Quarter ${i + 1}`]),
  ...Array.from({ length: 12 }, (_, i) => [`${two(i + 1)}-${two(i + 1)}`, new Date(2000, i, 1).toLocaleDateString('en-GB', { month: 'long' })])
];

const exportConfig = {
  title: 'Budget and Spending',
  columns: [
    { header: 'Category', accessor: 'name' },
    { header: 'Budget (KSh)', accessor: 'budget', type: 'currency' }, { header: 'Spent (KSh)', accessor: 'spent', type: 'currency' },
    { header: 'Left (KSh)', accessor: 'left', type: 'currency' }, { header: 'Status', accessor: 'status' }
  ],
  summaryFields: [
    { label: 'Budget', value: 'budget', format: 'currency' }, { label: 'Spent', value: 'spent', format: 'currency' },
    { label: 'Left', value: 'left', format: 'currency' }
  ]
};

const BudgetVsActual = () => {
  const [year, setYear] = useState(YEARS[0]);
  const [period, setPeriod] = useState(PERIODS[0][0]);
  const [first, last] = period.split('-').map(month => `${year}-${month}`);
  const { data, failed, loading, reload } = useSection(useCallback(async () => (await financialAPI.getBudget({ first, last })).data.data, [first, last]));
  const totals = data?.totals;
  const figure = { isReady: Boolean(data), failed };
  const name = `${PERIODS.find(([key]) => key === period)[1]}, ${year}`;

  return (
    <div className={PAGE}>
      <PageHeader title="Budget and spending" note="What each category may cost, beside what it did cost">
        <RefreshButton onClick={reload} isLoading={loading} />
        {data?.rows.length > 0 && (
          <ExportButtons
            data={data.rows.map(row => ({ ...row, name: `${'  '.repeat(row.depth)}${row.name}`, status: getStanding(row.standing).label }))}
            customSummaryData={totals} config={exportConfig} filename={`budget_${first}_to_${last}`}
          />
        )}
        <PrintButton />
        <Link to="/expenses/categories" className={`${SECONDARY} no-print`}><FolderTree className="w-4 h-4 mr-2" />Set budgets</Link>
      </PageHeader>
      <div className="flex flex-wrap items-center gap-2 no-print">
        <select aria-label="Period" value={period} onChange={event => setPeriod(event.target.value)} className={SELECT}>
          {PERIODS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select aria-label="Year" value={year} onChange={event => setYear(event.target.value)} className={SELECT}>
          {YEARS.map(option => <option key={option} value={option}>{option}</option>)}
        </select>
      </div>

      <Figures count={4}>
        <Figure isMain icon={PiggyBank} label="Budget" value={formatMoney(totals?.budget)} note={name} {...figure} />
        <Figure icon={Receipt} color="bg-orange-50 text-orange-700" label="Spent" value={formatMoney(totals?.spent)} note="Approved or paid" {...figure} />
        <Figure icon={Scale} color="bg-emerald-50 text-emerald-700" label="Left" value={formatMoney(totals?.left)} note="Budget less spending" {...figure} />
        <Figure
          icon={TriangleAlert} color="bg-red-50 text-red-700" label="Over budget" note="Categories"
          value={data?.rows.filter(row => row.standing === 'over').length} {...figure}
        />
      </Figures>

      {failed ? <LoadFailed onRetry={reload}>The budget could not be loaded.</LoadFailed> : (
        <Card title="Each category" note={name} isFlush className={loading && data ? 'opacity-60' : ''}>
          {!data ? <RowsOutline /> : data.rows.length ? <BudgetTable rows={data.rows} totals={totals} /> : (
            <Empty icon={FolderTree} title="No categories yet">Add categories and their budgets first.</Empty>
          )}
        </Card>
      )}
    </div>
  );
};

export default BudgetVsActual;
