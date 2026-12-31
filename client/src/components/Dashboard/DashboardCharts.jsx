// src/components/Dashboard/DashboardCharts.jsx
// The charts on the admin dashboard. Neighbouring colours are chosen so that
// colour-blind readers can tell them apart.

import React from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import { formatCompact, formatCurrency } from '../../utils/feeFormatter';
import { fillMonths, foldRest, getMonthLabel } from '../../utils/dashboardUtils';
import { AXIS, BLUE, GREEN, GRID, HOVER, METHOD_COLORS, ORANGE, SURFACE, TICK, VIOLET } from '../../utils/chartColors';
import { Empty } from './Panel';

const COURSES_SHOWN = 6;

const OUTCOMES = [
  ['completed', 'Completed', BLUE],
  ['discontinued', 'Discontinued', ORANGE],
  ['attending', 'Attending now', GREEN],
  ['terminated', 'Terminated', VIOLET]
];

const METHODS = {
  mpesa: ['M-Pesa', METHOD_COLORS.mpesa],
  cooperative_bank: ['Co-operative Bank', METHOD_COLORS.cooperative_bank],
  family_bank: ['Family Bank', METHOD_COLORS.family_bank],
  cash: ['Cash', METHOD_COLORS.cash],
  bank_transfer: ['Bank transfer', METHOD_COLORS.bank_transfer],
  other: ['Other', METHOD_COLORS.other]
};

const plural = (count, word) => `${count.toLocaleString()} ${word}${count === 1 ? '' : 's'}`;
const share = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : '0%');

export const Swatch = ({ color }) => <span className="w-2.5 h-2.5 rounded-sm mr-2 flex-shrink-0" style={{ background: color }} />;

// `getLines` gives [label, value, colour] for the bar, point or slice under the pointer
export const Tip = ({ active, payload, title, getLines }) => {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="bg-white px-3 py-2 border border-gray-200 rounded-lg shadow-lg text-xs text-gray-600">
      <p className="text-sm font-medium text-gray-900 mb-1">{title(row)}</p>
      {getLines(row).map(([label, value, color]) => (
        <p key={label} className="flex items-center justify-between gap-5 py-0.5">
          <span className="flex items-center">{color && <Swatch color={color} />}{label}</span>
          <span className="font-medium text-gray-900">{value}</span>
        </p>
      ))}
    </div>
  );
};

const longMonth = (row) => getMonthLabel(row.month, true).replace(' ', ' 20');

export const MoneyChart = ({ data }) => {
  const months = fillMonths(data.byMonth, data.year, 'total');
  if (!data.collected) return <Empty>No fees were collected in this period</Empty>;
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={months} margin={{ top: 8, right: 24, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="dashboardMoney" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={BLUE} stopOpacity={0.28} />
              <stop offset="100%" stopColor={BLUE} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={AXIS} minTickGap={12} />
          <YAxis tickFormatter={formatCompact} tick={TICK} tickLine={false} axisLine={false} width={44} />
          <Tooltip content={
            <Tip title={longMonth} getLines={row => [['Collected', formatCurrency(row.total), BLUE], ['Payments', row.count || 0]]} />
          } />
          <Area
            type="linear" dataKey="total" isAnimationActive={false} stroke={BLUE} strokeWidth={2.5} fill="url(#dashboardMoney)"
            dot={{ r: 3, fill: BLUE, strokeWidth: 0 }} activeDot={{ r: 6, stroke: SURFACE, strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

// Names go above the bars, where long ones fit
export const CourseBars = ({ data }) => {
  const courses = foldRest(data.byCourse, COURSES_SHOWN, 'course');
  if (!courses.length) return <Empty>No fees were collected in this period</Empty>;
  const most = Math.max(...courses.map(course => course.total));
  return (
    <ul className="space-y-4">
      {courses.map(({ course, total, count }) => (
        <li key={course}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-gray-900 truncate" title={course}>{course}</span>
            <span className="font-semibold text-gray-900 whitespace-nowrap">{formatCurrency(total)}</span>
          </div>
          <div className="h-2.5 mt-1.5 bg-indigo-50 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${(total / most) * 100}%` }} />
          </div>
          <p className="text-xs text-gray-500 mt-1">{plural(count, 'payment')} · {share(total, data.collected)} of fees</p>
        </li>
      ))}
    </ul>
  );
};

export const MethodRing = ({ data }) => {
  if (!data.byMethod.length) return <Empty>No fees were collected in this period</Empty>;
  const getMethod = (row) => METHODS[row.method] || METHODS.other;
  return (
    <>
      <div className="relative h-44">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.byMethod} dataKey="total" nameKey="method" isAnimationActive={false} innerRadius="70%" outerRadius="100%"
              startAngle={90} endAngle={-270} stroke={SURFACE} strokeWidth={data.byMethod.length > 1 ? 2 : 0}
            >
              {data.byMethod.map(row => <Cell key={row.method} fill={getMethod(row)[1]} />)}
            </Pie>
            <Tooltip wrapperStyle={{ zIndex: 10 }} content={
              <Tip title={row => getMethod(row)[0]} getLines={row => [['Collected', formatCurrency(row.total)], ['Payments', row.count]]} />
            } />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-2xl font-bold text-gray-900">{data.paymentCount.toLocaleString()}</span>
          <span className="text-xs text-gray-500">{data.paymentCount === 1 ? 'payment' : 'payments'}</span>
        </div>
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {data.byMethod.map(row => (
          <li key={row.method} className="flex items-center text-gray-700">
            <Swatch color={getMethod(row)[1]} />
            <span className="flex-1">{getMethod(row)[0]}</span>
            <span className="font-medium text-gray-900">{share(row.total, data.collected)}</span>
          </li>
        ))}
      </ul>
    </>
  );
};

export const EnquiryLine = ({ data }) => {
  const months = fillMonths(data.enquiriesByMonth, data.year, 'count');
  if (!data.enquiriesByMonth.length) return <Empty>No online enquiries in this period</Empty>;
  return (
    <div className="h-60">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={months} margin={{ top: 8, right: 24, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={AXIS} minTickGap={8} />
          <YAxis allowDecimals={false} tick={TICK} tickLine={false} axisLine={false} width={28} />
          <Tooltip content={<Tip title={longMonth} getLines={row => [['Enquiries', row.count, VIOLET]]} />} />
          <Line
            type="linear" dataKey="count" isAnimationActive={false} stroke={VIOLET} strokeWidth={2.5}
            dot={{ r: 4, fill: SURFACE, stroke: VIOLET, strokeWidth: 2 }} activeDot={{ r: 6, fill: VIOLET, stroke: SURFACE, strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

// A thin gap between the parts of a column, and a rounded top on the last one
const ColumnPart = ({ part, ...props }) => {
  if (!(props.height > 0)) return null;
  const order = OUTCOMES.map(([key]) => key);
  const isTop = order.slice(order.indexOf(part) + 1).every(key => !props.payload[key]);
  return isTop
    ? <Rectangle {...props} radius={[4, 4, 0, 0]} />
    : <Rectangle {...props} y={props.y + 2} height={Math.max(0, props.height - 2)} />;
};

export const IntakeColumns = ({ data }) => {
  if (!data.intakes.length) return <Empty>No students joined an intake in this period</Empty>;
  const showYear = data.year === 'all';
  const rows = data.intakes.map(intake => ({ ...intake, month: intake.start, label: getMonthLabel(intake.start, showYear) }));
  const shown = OUTCOMES.filter(([key]) => data.outcomes[key]);
  const countAll = (row) => OUTCOMES.reduce((sum, [key]) => sum + row[key], 0);
  return (
    <>
      <div className="flex flex-wrap gap-x-5 gap-y-1 mb-3 text-sm text-gray-700">
        {shown.map(([key, label, color]) => (
          <span key={key} className="flex items-center"><Swatch color={color} />{label}</span>
        ))}
      </div>
      <div className="relative flex-1 min-h-60">
        <ResponsiveContainer width="100%" height="100%" className="absolute! inset-0">
          <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={AXIS} minTickGap={6} />
            <YAxis allowDecimals={false} tick={TICK} tickLine={false} axisLine={false} width={28} />
            <Tooltip cursor={{ fill: HOVER }} content={
              <Tip
                title={row => `${longMonth(row)} intake`}
                getLines={row => [
                  ['Students', countAll(row)],
                  ...OUTCOMES.filter(([key]) => row[key]).map(([key, label, color]) => [label, row[key], color])
                ]}
              />
            } />
            {shown.map(([key, label, color]) => (
              <Bar key={key} dataKey={key} name={label} stackId="students" fill={color} maxBarSize={32} isAnimationActive={false} shape={<ColumnPart part={key} />} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
};

export const OutcomeSplit = ({ data }) => {
  const all = OUTCOMES.reduce((sum, [key]) => sum + data.outcomes[key], 0);
  if (!all) return <Empty>No students joined an intake in this period</Empty>;
  const left = data.outcomes.discontinued + data.outcomes.terminated;
  const ended = data.outcomes.completed + left;
  return (
    <>
      <p className="text-4xl font-bold text-gray-900">{ended ? share(data.outcomes.completed, ended) : '–'}</p>
      <p className="text-sm text-gray-500 mt-1">
        {ended ? `of the ${plural(ended, 'enrolment')} that ended were completed` : 'No enrolment has ended yet'}
      </p>
      <div className="flex gap-0.5 h-4 my-5 rounded-full overflow-hidden" aria-hidden="true">
        {OUTCOMES.filter(([key]) => data.outcomes[key]).map(([key, , color]) => (
          <div key={key} style={{ flex: data.outcomes[key], background: color }} />
        ))}
      </div>
      <ul className="divide-y divide-gray-100 text-sm">
        {OUTCOMES.map(([key, label, color]) => (
          <li key={key} className="flex items-center py-2 text-gray-700">
            <Swatch color={color} />
            <span className="flex-1">{label}</span>
            <span className="font-semibold text-gray-900">{data.outcomes[key]}</span>
            <span className="w-12 text-right text-gray-500">{share(data.outcomes[key], all)}</span>
          </li>
        ))}
      </ul>
    </>
  );
};
