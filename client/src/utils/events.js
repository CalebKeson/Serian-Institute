// src/utils/events.js
import { BookOpen, Briefcase, DoorClosed, PartyPopper, Umbrella } from 'lucide-react';
import { getDay, getToday, nameDay, nameTime } from './days';

export const EVENT_TYPES = [
  { key: 'academic', label: 'Academic', note: 'exams, registration', icon: BookOpen, badge: 'bg-blue-100 text-blue-800' },
  { key: 'holiday', label: 'Holiday', note: 'a break from classes', icon: Umbrella, badge: 'bg-green-100 text-green-800' },
  { key: 'social', label: 'Social', note: 'sports, culture', icon: PartyPopper, badge: 'bg-purple-100 text-purple-800' },
  { key: 'administrative', label: 'Administrative', note: 'meetings, training', icon: Briefcase, badge: 'bg-gray-200 text-gray-800' },
  { key: 'closure', label: 'Closure', note: 'weather, emergency', icon: DoorClosed, badge: 'bg-orange-100 text-orange-800' }
];
export const getEventType = (key) => EVENT_TYPES.find(type => type.key === key) || EVENT_TYPES[0];

/** Who an event can be for, and is told about it */
export const AUDIENCES = [['students', 'Students'], ['instructors', 'Instructors'], ['staff', 'Staff']];

export const nameAudience = (roles = []) => {
  if (!roles.length || roles.includes('all')) return 'Everyone';
  return roles.map(role => AUDIENCES.find(([key]) => key === role)?.[1] || role).join(', ');
};

/** Such as "Dec 20 – 24, 2026" or "Dec 28, 2026 – Jan 3, 2027" */
export const nameDates = ({ startDate, endDate }) => {
  const [start, end] = [getDay(startDate), getDay(endDate)];
  if (start === end) return nameDay(start);
  if (start.slice(0, 7) === end.slice(0, 7)) {
    return `${nameDay(start, { month: 'short', day: 'numeric' })} – ${Number(end.slice(8))}, ${end.slice(0, 4)}`;
  }
  return `${nameDay(start)} – ${nameDay(end)}`;
};

export const nameHours = ({ isAllDay, startTime, endTime }) => (
  isAllDay || !startTime ? 'All day' : [startTime, endTime].filter(Boolean).map(nameTime).join(' – ')
);

export const isOnDay = (event, day) => getDay(event.startDate) <= day && getDay(event.endDate) >= day;

export const getEventStage = (event) => {
  const today = getToday();
  if (getDay(event.endDate) < today) return { label: 'Finished', color: 'bg-gray-100 text-gray-700' };
  return getDay(event.startDate) > today
    ? { label: 'Coming up', color: 'bg-blue-100 text-blue-800' }
    : { label: 'On now', color: 'bg-green-100 text-green-800' };
};

/** What the event stops, in a few words each */
export const getEffects = (event) => [
  event.isPublicHoliday && 'Public holiday', event.noClasses && 'No classes', event.officesClosed && 'Offices closed'
].filter(Boolean);
