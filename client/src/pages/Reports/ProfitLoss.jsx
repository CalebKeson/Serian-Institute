// src/pages/Reports/ProfitLoss.jsx
// What was earned less what was spent.

import React from 'react';
import { Percent, Scale, TrendingDown, TrendingUp } from 'lucide-react';
import { Card, Figures } from '../../components/Common/PageKit';
import Figure from '../../components/Dashboard/Figure';
import Panel from '../../components/Dashboard/Panel';
import ExportButtons from '../../components/Fees/ExportButtons';
import { PeriodColumns } from '../../components/Money/MoneyCharts';
import { Head, MoneyCell } from '../../components/Money/MoneyKit';
import ReportPage from '../../components/Money/ReportPage';
import Statement from '../../components/Money/Statement';
import { financialAPI } from '../../services/financialAPI';
import { BLUE, ORANGE } from '../../utils/chartColors';
import { TABLE, TD } from '../../utils/feesStyles';
import { formatMoney, getPeriodLabel } from '../../utils/money';
import { getProfitLines } from '../../utils/statements';

const SERIES = [['income', 'Income', BLUE], ['expenses', 'Expenses', ORANGE]];
const exportConfig = {
  title: 'Profit and Loss',
  columns: [
    { header: 'Period', accessor: 'label' },
    { header: 'Income (KSh)', accessor: 'income', type: 'currency' },
    { header: 'Expenses (KSh)', accessor: 'expenses', type: 'currency' },
    { header: 'Profit (KSh)', accessor: 'profit', type: 'currency' }
  ],
  summaryFields: [
    { label: 'Income', value: 'income', format: 'currency' }, { label: 'Expenses', value: 'expenses', format: 'currency' },
    { label: 'Profit', value: 'profit', format: 'currency' }
  ]
};

const ProfitLoss = () => (
  <ReportPage
    title="Profit and loss" note="What was earned, less what was spent" load={financialAPI.getProfitLoss}
    renderActions={({ data, range }) => (
      <ExportButtons
        data={data.periods.map(row => ({ ...row, label: getPeriodLabel(row.period) }))} customSummaryData={data.totals} config={exportConfig}
        filename={`profit_and_loss_${range.startDate}_to_${range.endDate}`}
      />
    )}
  >
    {({ data, figure, panel }) => (
      <>
        <Figures count={4}>
          <Figure isMain icon={Scale} label={data?.totals.profit < 0 ? 'Loss' : 'Profit'} value={formatMoney(Math.abs(data?.totals.profit))} note="Income less expenses" {...figure} />
          <Figure icon={TrendingUp} color="bg-blue-50 text-blue-700" label="Income" value={formatMoney(data?.totals.income)} note="Without shares and loans" {...figure} />
          <Figure icon={TrendingDown} color="bg-orange-50 text-orange-700" label="Expenses" value={formatMoney(data?.totals.expenses)} note="Approved or paid" {...figure} />
          <Figure icon={Percent} color="bg-violet-50 text-violet-700" label="Kept as profit" value={`${data?.totals.margin}%`} note="Of the income" {...figure} />
        </Figures>
        <div className="grid xl:grid-cols-5 gap-5 items-start">
          <Panel title="Income and expenses" outline="bars" className="xl:col-span-3" {...panel}>
            {report => <PeriodColumns periods={report.periods} series={SERIES} extra={[['profit', 'Profit']]} empty="Nothing was earned or spent in this period" />}
          </Panel>
          <Panel title="The account" className="xl:col-span-2" {...panel}>{report => <Statement lines={getProfitLines(report)} />}</Panel>
        </div>
        {data && (
          <Card title="Each period" isFlush>
            <div className="relative overflow-x-auto">
              <table className={TABLE}>
                <Head titles={['Period', ['Income', 'right'], ['Expenses', 'right'], ['Profit', 'right']]} />
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {data.periods.map(row => (
                    <tr key={row.period}>
                      <td className={`${TD} pl-5 font-medium text-gray-900 whitespace-nowrap`}>{getPeriodLabel(row.period)}</td>
                      <MoneyCell>{formatMoney(row.income)}</MoneyCell>
                      <MoneyCell>{formatMoney(row.expenses)}</MoneyCell>
                      <MoneyCell className={`font-semibold ${row.profit < 0 ? 'text-red-600' : 'text-gray-900'}`}>{formatMoney(row.profit)}</MoneyCell>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </>
    )}
  </ReportPage>
);

export default ProfitLoss;
