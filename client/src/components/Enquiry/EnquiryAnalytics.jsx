// src/components/Enquiry/EnquiryAnalytics.jsx
// Visits to the website's home page, and the enquiries that came from the website.

import React from 'react';
import { Eye, Footprints, MessageSquare, Percent, Users } from 'lucide-react';
import { analyticsAPI } from '../../services/analyticsAPI';
import { BLUE, ORANGE, VIOLET } from '../../utils/chartColors';
import { nameDay } from '../../utils/days';
import { TABLE, TD } from '../../utils/feesStyles';
import { getPeriodLabel } from '../../utils/money';
import { getEnquiryType, getSourceName } from '../../utils/requests';
import { Card, Empty, Figures } from '../Common/PageKit';
import Figure from '../Dashboard/Figure';
import Panel from '../Dashboard/Panel';
import ExportButtons from '../Fees/ExportButtons';
import { RowsOutline } from '../Fees/FeesKit';
import { PeriodColumns, ShareBars } from '../Money/MoneyCharts';
import { Head, MoneyCell } from '../Money/MoneyKit';
import ReportPage from '../Money/ReportPage';

const RANGES = [
  ['month', 'This month'], ['lastMonth', 'Last month'], ['30', 'Last 30 days'], ['90', 'Last 90 days'],
  ['12months', 'Last 12 months'], ['year', 'This year'], ['lastYear', 'Last year'], ['custom', 'Choose dates']
];

const exportConfig = {
  title: 'Enquiry Analytics',
  columns: [
    { header: 'Source', accessor: 'name' }, { header: 'Visitors', accessor: 'visitors' }, { header: 'Enquiries', accessor: 'enquiries' },
    { header: 'Visitors who enquired', accessor: 'share', type: 'percentage' }, { header: 'Came to the college', accessor: 'came' }
  ],
  summaryFields: [
    { label: 'Visitors', value: 'visitors', format: 'number' }, { label: 'Enquiries', value: 'enquiries', format: 'number' },
    { label: 'Came to the college', value: 'came', format: 'number' }
  ]
};

const count = (number) => number.toLocaleString();
const getShare = ({ enquired, visitors }) => (visitors ? Math.round((enquired / visitors) * 100) : 0);
const nameDate = (day) => nameDay(day, { month: 'short', day: 'numeric' });

/** Such as "4 more than the 30 days before" */
const compare = (now, before, days) => {
  const difference = now - before;
  if (!difference) return `The same as the ${days} days before`;
  return `${count(Math.abs(difference))} ${difference > 0 ? 'more' : 'fewer'} than the ${days} days before`;
};

const SourceTable = ({ sources }) => (
  <div className="relative overflow-x-auto">
    <table className={TABLE}>
      <Head titles={['Source', ['Visitors', 'right'], ['Enquiries', 'right'], ['Visitors who enquired', 'right'], ['Came to the college', 'right']]} />
      <tbody className="divide-y divide-gray-100 text-gray-700">
        {sources.map(source => (
          <tr key={source.key} className="hover:bg-gray-50">
            <td className={`${TD} pl-5 font-medium text-gray-900`}>{getSourceName(source.key)}</td>
            <MoneyCell>{count(source.visitors)}</MoneyCell>
            <MoneyCell className="font-semibold text-gray-900">{count(source.enquiries)}</MoneyCell>
            <MoneyCell>{source.visitors ? `${getShare(source)}%` : '–'}</MoneyCell>
            <MoneyCell>{count(source.came)}</MoneyCell>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const EnquiryAnalytics = () => (
  <ReportPage
    title="Enquiry analytics" note="Who visits the website, and who asks about the college" hasGroups={false}
    load={analyticsAPI.getReport} ranges={RANGES} start="30"
    renderActions={({ data, range }) => (
      <ExportButtons
        data={data.sources.map(source => ({ ...source, name: getSourceName(source.key), share: getShare(source) }))}
        customSummaryData={data.figures} config={exportConfig} filename={`enquiry_analytics_${range.startDate}_${range.endDate}`}
        includeDateRange={false} disabled={!data.sources.length}
      />
    )}
  >
    {({ data, panel, figure }) => {
      const now = data?.figures;
      const before = data?.previous;
      const columns = data && {
        periods: data.periods, format: count, isWhole: true, getLabel: data.isDaily ? nameDate : getPeriodLabel
      };
      const getRows = (rows, getName) => rows.filter(row => row.enquiries).map(row => ({ key: row.key, name: getName(row.key), total: row.enquiries }));
      return (
        <>
          <Figures count={4}>
            <Figure isMain icon={MessageSquare} label="Enquiries" value={now && count(now.enquiries)} note={now && compare(now.enquiries, before.enquiries, data.days)} {...figure} />
            <Figure icon={Users} color="bg-blue-50 text-blue-700" label="Visitors" value={now && count(now.visitors)} note={now && compare(now.visitors, before.visitors, data.days)} {...figure} />
            <Figure icon={Percent} color="bg-orange-50 text-orange-700" label="Visitors who enquired" value={now && `${getShare(now)}%`} note={now && `${count(now.enquired)} of ${count(now.visitors)}`} {...figure} />
            <Figure icon={Footprints} color="bg-emerald-50 text-emerald-700" label="Came to the college" value={now && count(now.came)} note="Of those who enquired" {...figure} />
          </Figures>

          <div className="grid xl:grid-cols-2 gap-5">
            <Panel title="Enquiries" note={data?.isDaily ? 'Each day' : 'Each month'} outline="bars" {...panel}>
              {() => <PeriodColumns {...columns} series={[['enquiries', 'Enquiries', VIOLET]]} empty="No enquiries in this period" />}
            </Panel>
            <Panel title="Visitors to the home page" note={data?.isDaily ? 'Each day' : 'Each month'} outline="bars" {...panel}>
              {() => <PeriodColumns {...columns} series={[['visitors', 'Visitors', BLUE]]} extra={[['views', 'Pages opened']]} empty="No visitors in this period" />}
            </Panel>
            <Panel title="Where enquiries come from" {...panel}>
              {({ sources }) => <ShareBars rows={getRows(sources, getSourceName)} color={VIOLET} format={count} empty="No enquiries in this period" />}
            </Panel>
            <Panel title="What people ask about" {...panel}>
              {({ types }) => <ShareBars rows={getRows(types, getEnquiryType)} color={ORANGE} format={count} empty="No enquiries in this period" />}
            </Panel>
          </div>

          {!figure.failed && (
            <Card title="Each source" note="How many visited the home page from there, and how many of them enquired" isFlush>
              {!data ? <RowsOutline rows={4} /> : data.sources.length
                ? <SourceTable sources={data.sources} />
                : <Empty icon={Eye} title="Nobody visited in this period">Choose a longer one.</Empty>}
            </Card>
          )}
        </>
      );
    }}
  </ReportPage>
);

export default EnquiryAnalytics;
