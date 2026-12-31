// src/components/Attendance/AttendanceCalendar.jsx
// A student's marks as a calendar. Choosing a day shows what was recorded.

import React, { useCallback, useState } from 'react';
import { attendanceAPI } from '../../services/attendanceAPI';
import { CHOICES, getStatus } from '../../utils/attendance';
import { LONG_DAY, getToday, nameDay, nameTime } from '../../utils/days';
import { useSection } from '../../utils/useSection';
import MonthGrid from '../Common/MonthGrid';
import { Badge } from '../Common/PageKit';
import { LoadFailed } from '../Fees/FeesKit';

// With two courses on one day, the one that needs attention shows
const WORST_FIRST = ['absent', 'late', 'excused', 'present'];

const AttendanceCalendar = ({ studentId, courseId }) => {
  const today = getToday();
  const [month, setMonth] = useState(`${today.slice(0, 7)}-01`);
  const [chosen, setChosen] = useState('');
  const load = useCallback(async () => {
    const [year, number] = month.split('-').map(Number);
    const { data } = await attendanceAPI.getStudentCalendar(studentId, { year, month: number, ...(courseId && { courseId }) });
    return data.data;
  }, [studentId, courseId, month]);
  const { data, failed, loading, reload } = useSection(load);
  if (failed) return <LoadFailed onRetry={reload}>The calendar could not be loaded.</LoadFailed>;

  const marksOn = (day) => (data || []).filter(mark => mark.date === day);
  const marks = marksOn(chosen);
  const changeMonth = (next) => {
    setMonth(next);
    setChosen('');
  };

  return (
    <>
      <MonthGrid month={month} onMonth={changeMonth} className={`transition-opacity ${loading ? 'opacity-60' : ''}`}>
        {(day, number) => {
          const onDay = marksOn(day);
          const status = getStatus(WORST_FIRST.find(key => onDay.some(mark => mark.status === key)));
          const shape = `h-12 sm:h-14 rounded-lg flex flex-col items-center justify-center text-sm font-medium ${day === today ? 'ring-2 ring-blue-600' : ''}`;
          if (!status) return <div className={`${shape} bg-gray-50 text-gray-500`}>{number}</div>;
          const Icon = status.icon;
          return (
            <button
              type="button" onClick={() => setChosen(day)} aria-pressed={chosen === day} aria-label={`${nameDay(day)}: ${status.label}`}
              className={`${shape} w-full ${status.badge} ${chosen === day ? 'outline-2 outline-current' : ''}`}
            >
              {number}<Icon className="w-3.5 h-3.5 mt-0.5" />
            </button>
          );
        }}
      </MonthGrid>
      {marks.length > 0 && (
        <div className="mt-4 p-4 rounded-xl bg-gray-50 text-sm">
          <p className="font-medium text-gray-900">{nameDay(chosen, LONG_DAY)}</p>
          <ul className="mt-2 space-y-2">
            {marks.map((mark, index) => {
              const { label, badge } = getStatus(mark.status);
              return (
                <li key={index} className="flex flex-wrap items-center gap-2 text-gray-700">
                  <Badge label={label} color={badge} />
                  {[mark.courseName, mark.status === 'late' && mark.checkInTime && `arrived ${nameTime(mark.checkInTime)}`, mark.notes].filter(Boolean).join(' · ')}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <ul className="mt-4 flex flex-wrap gap-2">
        {CHOICES.map(({ key, label, badge }) => <li key={key}><Badge label={label} color={badge} /></li>)}
      </ul>
    </>
  );
};

export default AttendanceCalendar;
