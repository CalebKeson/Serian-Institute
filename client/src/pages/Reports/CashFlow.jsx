// src/pages/Reports/CashFlow.jsx
// The money that came in and went out, and what was left after each period.

import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Landmark, Wallet } from 'lucide-react';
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
import { getCashLines } from '../../utils/statements';

const SERIES = [['in', 'Money in', BLUE], ['out', 'Money out', ORANGE]];
const exportConfig = {
  title: 'Cash Flow',
  columns: [
    { header: 'Period', accessor: 'label' },
    { header: 'Money in (KSh)', accessor: 'in', type: 'currency' },
    { header: 'Money out (KSh)', accessor: 'out', type: 'currency' },
    { header: 'Difference (KSh)', accessor: 'net', type: 'currency' },
    { header: 'Money at the end (KSh)', accessor: 'closing', type: 'currency' }
  ],
  summaryFields: [
    { label: 'Money at the start', value: 'opening', format: 'currency' }, { label: 'Money at the end', value: 'closing', format: 'currency' }
  ]
};

const CashFlow = () => (
  <ReportPage
    title="Cash flow" note="Money that came in and went out, on the day it moved" load={financialAPI.getCashFlow}
    renderActions={({ data, range }) => (
      <ExportButtons
        data={data.periods.map(row => ({ ...row, label: getPeriodLabel(row.period) }))} customSummaryData={{ opening: data.opening, closing: data.closing }}
        config={exportConfig} filename={`cash_flow_${range.startDate}_to_${range.endDate}`}
      />
    )}
  >
    {({ data, figure, panel }) => (
      <>
        <Figures count={4}>
          <Figure isMain icon={Wallet} label="Money at the end" value={formatMoney(data?.closing)} note="Everything recorded so far" {...figure} />
          <Figure icon={Landmark} color="bg-gray-100 text-gray-600" label="Money at the start" value={formatMoney(data?.opening)} note="From earlier records" {...figure} />
          <Figure icon={ArrowDownLeft} color="bg-blue-50 text-blue-700" label="Money in" value={formatMoney(data?.totals.in)} note="With shares and loans" {...figure} />
          <Figure icon={ArrowUpRight} color="bg-orange-50 text-orange-700" label="Money out" value={formatMoney(data?.totals.out)} note="Paid expenses and directors" {...figure} />
        </Figures>
        <div className="grid xl:grid-cols-5 gap-5 items-start">
          <Panel title="Money in and out" outline="bars" className="xl:col-span-3" {...panel}>
            {report => <PeriodColumns periods={report.periods} series={SERIES} extra={[['closing', 'Left at the end']]} empty="No money moved in this period" />}
          </Panel>
          <Panel title="The account" className="xl:col-span-2" {...panel}>{report => <Statement lines={getCashLines(report)} />}</Panel>
        </div>
        {data && (
          <Card title="Each period" isFlush>
            <div className="relative overflow-x-auto">
              <table className={TABLE}>
                <Head titles={['Period', ['Money in', 'right'], ['Money out', 'right'], ['Difference', 'right'], ['Left at the end', 'right']]} />
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {data.periods.map(row => (
                    <tr key={row.period}>
                      <td className={`${TD} pl-5 font-medium text-gray-900 whitespace-nowrap`}>{getPeriodLabel(row.period)}</td>
                      <MoneyCell>{formatMoney(row.in)}</MoneyCell>
                      <MoneyCell>{formatMoney(row.out)}</MoneyCell>
                      <MoneyCell className={row.net < 0 ? 'text-red-600' : ''}>{formatMoney(row.net)}</MoneyCell>
                      <MoneyCell className="font-semibold text-gray-900">{formatMoney(row.closing)}</MoneyCell>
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

export default CashFlow;
