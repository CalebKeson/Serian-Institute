// src/components/Money/MoneyReport.jsx
// The Reports tab of the income page and of the expenses page.

import React, { useCallback, useState } from 'react';
import { useSection } from '../../utils/useSection';
import { RANGES } from '../../utils/money';
import RangePicker from '../Attendance/RangePicker';
import Panel from '../Dashboard/Panel';
import { PeriodColumns, ShareBars } from './MoneyCharts';

/**
 * @param {Function} load - Takes { startDate, endDate } and returns a promise of the figures. Must not change between renders.
 * @param {Function} getRows - The rows of the shares, from the figures
 */
const MoneyReport = ({ load, getRows, color, columnsTitle, sharesTitle, label, empty, renderFigures }) => {
  const [range, setRange] = useState(null);
  const { data, failed, loading, reload } = useSection(useCallback(() => (range ? load(range) : Promise.resolve(null)), [load, range]));
  const panel = { data, failed, onRetry: reload, isStale: loading && Boolean(data) };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2"><RangePicker onChange={setRange} start="12months" ranges={RANGES} /></div>
      {renderFigures({ data, figure: { isReady: Boolean(data), failed } })}
      <div className="grid xl:grid-cols-5 gap-5">
        <Panel title={columnsTitle} outline="bars" className="xl:col-span-3" {...panel}>
          {figures => <PeriodColumns periods={figures.byMonth} series={[['total', label, color]]} empty={empty} />}
        </Panel>
        <Panel title={sharesTitle} className="xl:col-span-2" {...panel}>
          {figures => <ShareBars rows={getRows(figures)} color={color} empty={empty} />}
        </Panel>
      </div>
    </div>
  );
};

export default MoneyReport;
