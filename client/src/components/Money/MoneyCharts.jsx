// src/components/Money/MoneyCharts.jsx
import React from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AXIS, GRID, HOVER, TICK } from '../../utils/chartColors';
import { formatCompact } from '../../utils/feeFormatter';
import { formatMoney, getPeriodLabel } from '../../utils/money';
import { Swatch, Tip } from '../Dashboard/DashboardCharts';
import { Empty } from '../Dashboard/Panel';

/**
 * Columns for each month or quarter, side by side when there are several
 * @param {Array} periods - Rows with `period` and a number for each series
 * @param {Array} series - [key, label, colour]
 * @param {Array} extra - [key, label] of other numbers to give when pointing at a period
 * @param {Function} format - How a number is written. Money unless told otherwise.
 * @param {boolean} isWhole - For counts, so that the scale has no halves
 */
export const PeriodColumns = ({ periods, series, extra = [], empty, format = formatMoney, getLabel = getPeriodLabel, isWhole }) => {
  if (!periods.some(row => series.some(([key]) => row[key]))) return <Empty>{empty}</Empty>;
  return (
    <>
      {series.length > 1 && (
        <div className="flex flex-wrap gap-x-5 gap-y-1 mb-3 text-sm text-gray-700">
          {series.map(([key, label, color]) => <span key={key} className="flex items-center"><Swatch color={color} />{label}</span>)}
        </div>
      )}
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={periods} barGap={2} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="period" tickFormatter={getLabel} tick={TICK} tickLine={false} axisLine={AXIS} minTickGap={8} />
            <YAxis allowDecimals={!isWhole} tickFormatter={formatCompact} tick={TICK} tickLine={false} axisLine={false} width={44} />
            <Tooltip cursor={{ fill: HOVER }} content={
              <Tip
                title={row => getLabel(row.period)}
                getLines={row => [...series, ...extra].map(([key, label, color]) => [label, format(row[key]), color])}
              />
            } />
            {series.map(([key, label, color]) => (
              <Bar key={key} dataKey={key} name={label} fill={color} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
};

/** Each row with its share of the whole. `rows` have name, total and perhaps a note. */
export const ShareBars = ({ rows, color, empty, limit = 8, format = formatMoney }) => {
  if (!rows.length) return <Empty>{empty}</Empty>;
  const all = rows.reduce((sum, row) => sum + row.total, 0);
  const rest = rows.slice(limit - 1);
  const shown = rows.length <= limit ? rows : [
    ...rows.slice(0, limit - 1),
    { key: 'rest', name: `${rest.length} others`, total: rest.reduce((sum, row) => sum + row.total, 0) }
  ];
  const most = Math.max(...shown.map(row => row.total));
  return (
    <ul className="mb-auto space-y-4">
      {shown.map(({ key, name, total }) => (
        <li key={key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-gray-900 truncate" title={name}>{name}</span>
            <span className="font-semibold text-gray-900 whitespace-nowrap">
              {format(total)}
              <span className="ml-2 inline-block w-9 text-right font-normal text-gray-500">{Math.round((total / all) * 100)}%</span>
            </span>
          </div>
          <div className="h-2.5 mt-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${(total / most) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
};
