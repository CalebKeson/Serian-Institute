// src/components/Common/MonthGrid.jsx
// A month as a calendar. Give it a function that draws one day.

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ICON_BUTTON, SECONDARY } from '../../utils/feesStyles';
import { getToday, nameDay, toDay } from '../../utils/days';

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** `month` is the first day of the month shown, such as "2026-11-01" */
const MonthGrid = ({ month, onMonth, className = '', children }) => {
  const [year, number] = month.split('-').map(Number);
  const blanks = new Date(year, number - 1, 1).getDay();
  const length = new Date(year, number, 0).getDate();
  const move = (step) => onMonth(toDay(year, number + step, 1));

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 aria-live="polite" className="font-semibold text-gray-900">{nameDay(month, { month: 'long', year: 'numeric' })}</h2>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => move(-1)} aria-label="Previous month" title="Previous month" className={ICON_BUTTON}><ChevronLeft className="w-5 h-5" /></button>
          <button type="button" onClick={() => onMonth(`${getToday().slice(0, 7)}-01`)} className={`${SECONDARY} !h-9 !px-3`}>Today</button>
          <button type="button" onClick={() => move(1)} aria-label="Next month" title="Next month" className={ICON_BUTTON}><ChevronRight className="w-5 h-5" /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {WEEK.map(day => <div key={day} aria-hidden="true" className="pb-1 text-center text-xs font-medium text-gray-500">{day}</div>)}
        {Array.from({ length: blanks }, (_, blank) => <div key={`blank-${blank}`} />)}
        {Array.from({ length }, (_, index) => {
          const day = toDay(year, number, index + 1);
          return <React.Fragment key={day}>{children(day, index + 1)}</React.Fragment>;
        })}
      </div>
    </div>
  );
};

export default MonthGrid;
