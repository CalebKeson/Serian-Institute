// src/components/Attendance/AttendanceReport.jsx
// A course's attendance over a period: totals, a chart and the days behind it.

import React, { useCallback, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarCheck, CalendarDays, Percent, UserX } from 'lucide-react';
import { attendanceAPI } from '../../services/attendanceAPI';
import { CHOICES, STATUSES, getRate } from '../../utils/attendance';
import { AXIS, GRID, HOVER, TICK } from '../../utils/chartColors';
import { nameDay } from '../../utils/days';
import { SELECT, TABLE, TD, TH } from '../../utils/feesStyles';
import { usePages } from '../../utils/usePages';
import { useSection } from '../../utils/useSection';
import { Card, Empty, Figures } from '../Common/PageKit';
import { Swatch, Tip } from '../Dashboard/DashboardCharts';
import Figure from '../Dashboard/Figure';
import ExportButtons from '../Fees/ExportButtons';
import { LoadFailed, Pager, PageOutline } from '../Fees/FeesKit';
import RangePicker from './RangePicker';

const GROUPS = { day: 'Day', week: 'Week', month: 'Month' };

const nameGroup = (date, group) => {
  if (group === 'month') return nameDay(`${date}-01`, { month: 'long', year: 'numeric' });
  return group === 'week' ? `Week of ${nameDay(date)}` : nameDay(date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
};
const nameShort = (date, group) => (group === 'month'
  ? nameDay(`${date}-01`, { month: 'short', year: '2-digit' })
  : nameDay(date, { month: 'short', day: 'numeric' }));

const total = (row) => STATUSES.reduce((sum, { key }) => sum + row[key], 0);

const KEYS = STATUSES.map(({ key }) => key);

// A thin gap between the parts of a column, and a rounded top on the last one
const ColumnPart = ({ part, ...props }) => {
  if (!(props.height > 0)) return null;
  const isTop = KEYS.slice(KEYS.indexOf(part) + 1).every(key => !props.payload[key]);
  return isTop
    ? <Rectangle {...props} radius={[4, 4, 0, 0]} />
    : <Rectangle {...props} y={props.y + 2} height={Math.max(0, props.height - 2)} />;
};

const Columns = ({ rows }) => (
  <>
    <div className="flex flex-wrap gap-x-5 gap-y-1 mb-3 text-sm text-gray-700">
      {CHOICES.map(({ key, label, chart }) => <span key={key} className="flex items-center"><Swatch color={chart} />{label}</span>)}
    </div>
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="short" tick={TICK} tickLine={false} axisLine={AXIS} minTickGap={12} />
          <YAxis allowDecimals={false} tick={TICK} tickLine={false} axisLine={false} width={28} />
          <Tooltip cursor={{ fill: HOVER }} content={
            <Tip title={row => row.name} getLines={row => CHOICES.map(({ key, label, chart }) => [label, row[key], chart])} />
          } />
          {STATUSES.map(({ key, label, chart }) => (
            <Bar key={key} dataKey={key} name={label} stackId="marks" fill={chart} maxBarSize={32} isAnimationActive={false} shape={<ColumnPart part={key} />} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  </>
);

const Days = ({ rows, group }) => {
  const { shown, pager } = usePages(rows);
  return (
    <Card title={`By ${group}`} isFlush>
      <div className="overflow-x-auto">
        <table className={TABLE}>
          <thead className="bg-gray-50 border-y border-gray-200">
            <tr>
              <th scope="col" className={`${TH} !pl-5`}>{GROUPS[group]}</th>
              {CHOICES.map(({ key, label }) => <th key={key} scope="col" className={`${TH} text-right`}>{label}</th>)}
              <th scope="col" className={`${TH} !pr-5 text-right`}>Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {shown.map(row => (
              <tr key={row.date}>
                <td className={`${TD} !pl-5 font-medium text-gray-900 whitespace-nowrap`}>{row.name}</td>
                {CHOICES.map(({ key }) => <td key={key} className={`${TD} text-right text-gray-700`}>{row[key]}</td>)}
                <td className={`${TD} !pr-5 text-right font-medium text-gray-900`}>{row.rate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager {...pager} />
    </Card>
  );
};

const AttendanceReport = ({ course }) => {
  const [range, setRange] = useState(null);
  const [group, setGroup] = useState('day');
  const { startDate, endDate } = range || {};

  const load = useCallback(async () => {
    if (!startDate) return null;
    const { data } = await attendanceAPI.getReport({ courseId: course._id, startDate, endDate, groupBy: group });
    return { summary: data.summary, rows: data.data.map(row => ({
      ...row, name: nameGroup(row.date, group), short: nameShort(row.date, group), rate: getRate({ ...row, total: total(row) })
    })), group };
  }, [course._id, startDate, endDate, group]);
  const { data, failed, loading, reload } = useSection(load);

  const summary = data?.summary;
  const rows = data?.rows || [];
  const exportConfig = {
    title: `${course.name} (${course.courseCode}) - Attendance`,
    columns: [
      { header: GROUPS[group], accessor: 'name', width: 24 },
      ...CHOICES.map(({ key, label }) => ({ header: label, accessor: key, width: 12 })),
      { header: 'Rate', accessor: 'rate', width: 10, type: 'percentage' }
    ]
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <RangePicker onChange={setRange} />
        <select value={group} onChange={event => setGroup(event.target.value)} aria-label="Show by" className={SELECT}>
          {Object.entries(GROUPS).map(([key, label]) => <option key={key} value={key}>By {label.toLowerCase()}</option>)}
        </select>
        <div className="sm:ml-auto">
          <ExportButtons
            data={[...rows].reverse()} config={exportConfig} filename={`${course.courseCode}_attendance`} disabled={!rows.length}
            period={startDate ? `${nameDay(startDate)} to ${nameDay(endDate)}` : ''}
          />
        </div>
      </div>
      {failed ? <LoadFailed onRetry={reload}>The report could not be loaded.</LoadFailed> : !data ? <PageOutline label="the report" /> : (
        <div className={`space-y-5 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <Figures count={4}>
            <Figure isMain icon={Percent} label="Attendance rate" value={summary.totalRecords ? `${getRate({ ...summary, total: summary.totalRecords })}%` : '–'} note="Present or excused" />
            <Figure icon={CalendarDays} color="bg-blue-50 text-blue-700" label="Class days marked" value={summary.totalDays} note={`${summary.totalRecords} marks in all`} />
            <Figure icon={CalendarCheck} color="bg-emerald-50 text-emerald-700" label="Average attending" value={Math.round(summary.averageAttendance * 10) / 10} note="Students a day, with the late ones" />
            <Figure icon={UserX} color="bg-orange-50 text-orange-700" label="Absences" value={summary.absent} note={`${summary.late} late, ${summary.excused} excused`} />
          </Figures>
          {rows.length ? (
            <>
              <Card title="Attendance over time" note={`${nameDay(startDate)} to ${nameDay(endDate)}`}><Columns rows={rows} /></Card>
              <Days rows={[...rows].reverse()} group={data.group} />
            </>
          ) : (
            <Card isFlush><Empty icon={CalendarDays} title="Nothing was marked in this period">Choose other dates to see more.</Empty></Card>
          )}
        </div>
      )}
    </>
  );
};

export default AttendanceReport;
