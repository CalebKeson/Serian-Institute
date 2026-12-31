// src/components/Attendance/RangePicker.jsx
// A period from a list, or two dates of the person's own choosing.

import React, { useEffect, useState } from 'react';
import { RANGES, getRange } from '../../utils/attendance';
import { getToday } from '../../utils/days';
import { INPUT, SELECT } from '../../utils/feesStyles';

/** Calls `onChange` with { startDate, endDate }, also once at the start. It must not change between renders. */
const RangePicker = ({ onChange, start = '30' }) => {
  const [chosen, setChosen] = useState(start);
  const [dates, setDates] = useState(() => getRange(start));
  const isWrong = dates.startDate > dates.endDate;

  useEffect(() => {
    if (dates.startDate && dates.endDate && dates.startDate <= dates.endDate) onChange(dates);
  }, [dates, onChange]);

  const choose = (key) => {
    setChosen(key);
    if (key !== 'custom') setDates(getRange(key));
  };
  const dateBox = (name, label) => (
    <input
      type="date" aria-label={label} value={dates[name]} max={getToday()} aria-invalid={isWrong || undefined}
      onChange={event => setDates(previous => ({ ...previous, [name]: event.target.value }))} className={`${INPUT} !w-auto`}
    />
  );

  return (
    <>
      <select value={chosen} onChange={event => choose(event.target.value)} aria-label="Period" className={SELECT}>
        {RANGES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      {chosen === 'custom' && (
        <>
          {dateBox('startDate', 'From')}
          <span className="text-sm text-gray-500">to</span>
          {dateBox('endDate', 'To')}
          {isWrong && <span role="alert" className="text-sm text-red-600">The first date is after the last.</span>}
        </>
      )}
    </>
  );
};

export default RangePicker;
