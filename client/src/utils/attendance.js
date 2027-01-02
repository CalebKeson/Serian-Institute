// src/utils/attendance.js
import { CheckCircle, Clock, FileText, XCircle } from 'lucide-react';
import { BLUE, GREEN, ORANGE, VIOLET } from './chartColors';
import { addDays, getToday, toDay } from './days';

/** In this order, colour-blind readers can tell neighbouring colours apart */
export const STATUSES = [
  { key: 'late', label: 'Late', icon: Clock, chart: VIOLET, badge: 'bg-purple-100 text-purple-800' },
  { key: 'present', label: 'Present', icon: CheckCircle, chart: GREEN, badge: 'bg-green-100 text-green-800' },
  { key: 'absent', label: 'Absent', icon: XCircle, chart: ORANGE, badge: 'bg-orange-100 text-orange-800' },
  { key: 'excused', label: 'Excused', icon: FileText, chart: BLUE, badge: 'bg-blue-100 text-blue-800' }
];

/** The order they are offered in when marking */
export const CHOICES = ['present', 'absent', 'late', 'excused'].map(key => STATUSES.find(status => status.key === key));

export const getStatus = (key) => STATUSES.find(status => status.key === key);

export const countMarks = (records) => records.reduce(
  (counts, { status }) => (status ? { ...counts, [status]: counts[status] + 1, total: counts.total + 1 } : counts),
  { present: 0, absent: 0, late: 0, excused: 0, total: 0 }
);

/** The share present or excused, the same as the server works it out */
export const getRate = ({ present = 0, excused = 0, total = 0 }) => (total ? Math.round(((present + excused) / total) * 100) : 0);

/** When a class such as "2:00 PM - 4:00 PM" starts, as "14:00" */
export const getClassStart = (schedule) => {
  const [, hour, minute, half] = schedule?.time?.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i) || [];
  if (!hour) return null;
  const hours = (Number(hour) % 12) + (half.toUpperCase() === 'PM' ? 12 : 0);
  return `${String(hours).padStart(2, '0')}:${minute}`;
};

const toMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

/** Such as "1 h 15 min late", or nothing when it cannot be worked out */
export const getLateness = (time, start) => {
  const late = time && start ? toMinutes(time) - toMinutes(start) : 0;
  if (late <= 0) return '';
  const hours = Math.floor(late / 60);
  return `${[hours && `${hours} h`, late % 60 && `${late % 60} min`].filter(Boolean).join(' ')} late`;
};

export const RANGES = [
  ['week', 'This week'], ['month', 'This month'], ['lastMonth', 'Last month'],
  ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['year', 'This year'], ['custom', 'Choose dates']
];

export const getRange = (key) => {
  const today = getToday();
  const [year, month] = today.split('-').map(Number);
  const starts = {
    week: () => addDays(today, -new Date().getDay()),
    month: () => toDay(year, month, 1),
    lastMonth: () => toDay(year, month - 1, 1),
    30: () => addDays(today, -29),
    90: () => addDays(today, -89),
    year: () => toDay(year, 1, 1),
    lastYear: () => toDay(year - 1, 1, 1),
    '12months': () => toDay(year, month - 11, 1)
  };
  const ends = { lastMonth: () => toDay(year, month, 0), lastYear: () => toDay(year - 1, 12, 31) };
  return { startDate: starts[key](), endDate: ends[key]?.() || today };
};
