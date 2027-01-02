// src/components/Attendance/RangePicker.jsx
// A period from a list, or two dates of the person's own choosing.

import React, { useEffect, useState } from 'react';
import { RANGES, getRange } from '../../utils/attendance';
import { getToday } from '../../utils/days';
import { INPUT, SELECT } from '../../utils/feesStyles';

const NO_DATES = { startDate: '', endDate: '' };

/**
 * Calls `onChange` with { startDate, endDate }, also once at the start. It must not
 * change between renders. Start with 'any' to offer "Any date" too, which gives no dates.
 */
const RangePicker = ({ onChange, start = '30', ranges = RANGES }) => {
  const [chosen, setChosen] = useState(start);
  const [dates, setDates] = useState(() => (start === 'any' ? NO_DATES : getRange(start)));
  const isWrong = dates.startDate > dates.endDate;

  useEffect(() => {
    const isAny = chosen === 'any';
    if (isAny || (dates.startDate && dates.endDate && dates.startDate <= dates.endDate)) onChange(dates);
  }, [chosen, dates, onChange]);

  const choose = (key) => {
    setChosen(key);
    if (key === 'any') setDates(NO_DATES);
    else if (key !== 'custom') setDates(getRange(key));
    else if (!dates.startDate) setDates(getRange('month'));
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
        {start === 'any' && <option value="any">Any date</option>}
        {ranges.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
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
