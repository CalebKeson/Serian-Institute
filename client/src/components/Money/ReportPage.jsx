// src/components/Money/ReportPage.jsx
// The heading, the choice of period and the loading of a financial report.

import React, { useCallback, useState } from 'react';
import { useSection } from '../../utils/useSection';
import { nameDay } from '../../utils/days';
import { PAGE, SELECT } from '../../utils/feesStyles';
import { RANGES } from '../../utils/money';
import RangePicker from '../Attendance/RangePicker';
import { PageHeader, RefreshButton } from '../Fees/FeesKit';
import { PrintButton } from './MoneyKit';

/**
 * `load` takes { startDate, endDate, groupBy } and must not change between renders.
 * `children` and `renderActions` are functions given { data, panel, figure, range }:
 * `panel` and `figure` are what a Panel or a Figure needs to show loading or failure.
 */
const ReportPage = ({ title, note, load, hasGroups = true, ranges = RANGES, start = '12months', renderActions, children }) => {
  const [dates, setDates] = useState(null);
  const [groupBy, setGroupBy] = useState('month');
  const request = useCallback(async () => (dates ? (await load({ ...dates, groupBy })).data.data : null), [load, dates, groupBy]);
  const { data, failed, loading, reload } = useSection(request);
  const state = {
    data, range: { ...dates, groupBy },
    figure: { isReady: Boolean(data), failed },
    panel: { data, failed, onRetry: reload, isStale: loading && Boolean(data) }
  };

  return (
    <div className={PAGE}>
      <PageHeader title={title} note={note}>
        <RefreshButton onClick={reload} isLoading={loading} />
        {data && renderActions?.(state)}
        <PrintButton />
      </PageHeader>
      <div className="flex flex-wrap items-center gap-2 no-print">
        <RangePicker onChange={setDates} start={start} ranges={ranges} />
        {hasGroups && (
          <select aria-label="Show by" value={groupBy} onChange={event => setGroupBy(event.target.value)} className={SELECT}>
            <option value="month">By month</option>
            <option value="quarter">By quarter</option>
          </select>
        )}
      </div>
      {dates && <p className="hidden print:block text-sm text-gray-700">{nameDay(dates.startDate)} to {nameDay(dates.endDate)}</p>}
      {children(state)}
    </div>
  );
};

export default ReportPage;
