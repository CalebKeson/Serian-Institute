// src/pages/Events/Events.jsx
// What is happening at the college, as a list or a month.

import React, { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { CalendarDays, Plus } from 'lucide-react';
import MonthGrid from '../../components/Common/MonthGrid';
import { Card, Empty, ServerPager, Tabs } from '../../components/Common/PageKit';
import EventRow from '../../components/Events/EventRow';
import { LoadFailed, PageHeader, RefreshButton, RowsOutline } from '../../components/Fees/FeesKit';
import { eventAPI } from '../../services/eventAPI';
import { useAuthStore } from '../../stores/authStore';
import { LONG_DAY, getToday, nameDay, toDay } from '../../utils/days';
import { EVENT_TYPES, getEventType, isOnDay } from '../../utils/events';
import { PAGE, PRIMARY, SELECT } from '../../utils/feesStyles';
import { useSection } from '../../utils/useSection';
import { useServerList } from '../../utils/useServerList';

const PER_PAGE = 10;
const FITS = 2; // events named inside one day of the calendar

const List = ({ eventType, upcoming }) => {
  const { rows, pagination, isReady, failed, loading, reload, onPage } = useServerList(eventAPI.getEvents, '', { eventType, upcoming, limit: PER_PAGE });
  if (failed) return <LoadFailed onRetry={reload}>The events could not be loaded.</LoadFailed>;
  return (
    <Card title={upcoming ? 'Now and coming up' : 'All events'} isFlush>
      {!isReady ? <div role="status"><span className="sr-only">Loading the events</span><RowsOutline /></div> : rows.length ? (
        <div className={`transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <ul className="border-t border-gray-100 divide-y divide-gray-100">{rows.map(event => <EventRow key={event._id} event={event} />)}</ul>
          <ServerPager pagination={pagination} onPage={onPage} noun="events" />
        </div>
      ) : (
        <Empty icon={CalendarDays} title={upcoming ? 'Nothing coming up' : 'No events'}>
          {eventType ? 'Try another type.' : 'Holidays, exams and other events appear here.'}
        </Empty>
      )}
    </Card>
  );
};

const Month = ({ eventType }) => {
  const today = getToday();
  const [month, setMonth] = useState(`${today.slice(0, 7)}-01`);
  const [chosen, setChosen] = useState(today);
  const { data, failed, loading, reload } = useSection(useCallback(async () => {
    const [year, number] = month.split('-').map(Number);
    return (await eventAPI.getEventsBetween(month, toDay(year, number + 1, 0))).data.data;
  }, [month]));
  if (failed) return <LoadFailed onRetry={reload}>The calendar could not be loaded.</LoadFailed>;

  const eventsOn = (day) => (data || []).filter(event => isOnDay(event, day) && (!eventType || event.eventType === eventType));
  const changeMonth = (next) => {
    setMonth(next);
    setChosen(next.slice(0, 7) === today.slice(0, 7) ? today : next);
  };
  const events = eventsOn(chosen);

  return (
    <div className="grid lg:grid-cols-3 gap-5 items-start">
      <Card className="lg:col-span-2">
        <MonthGrid month={month} onMonth={changeMonth} className={`transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {(day, number) => {
            const onDay = eventsOn(day);
            return (
              <button
                type="button" onClick={() => setChosen(day)} aria-pressed={chosen === day}
                aria-label={`${nameDay(day)}${onDay.length ? `: ${onDay.map(event => event.title).join(', ')}` : ''}`}
                className={`min-w-0 h-14 sm:h-24 p-1 sm:p-1.5 rounded-lg border text-left flex flex-col gap-1 ${
                  chosen === day ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-white hover:border-blue-300'}`}
              >
                <span className={`h-6 min-w-6 px-1 rounded-full inline-flex items-center justify-center text-xs font-medium self-start ${
                  day === today ? 'bg-blue-600 text-white' : 'text-gray-700'}`}>{number}</span>
                <span className="hidden sm:block w-full space-y-1">
                  {onDay.slice(0, FITS).map(event => (
                    <span key={event._id} className={`block px-1.5 py-0.5 rounded text-xs truncate ${getEventType(event.eventType).badge}`}>{event.title}</span>
                  ))}
                  {onDay.length > FITS && <span className="block px-1.5 text-xs leading-none text-gray-600">{onDay.length - FITS} more</span>}
                </span>
                {onDay.length > 0 && (
                  <span className={`sm:hidden self-center px-1.5 rounded-full text-xs font-medium ${getEventType(onDay[0].eventType).badge}`}>{onDay.length}</span>
                )}
              </button>
            );
          }}
        </MonthGrid>
      </Card>
      <Card title={nameDay(chosen, LONG_DAY)} isFlush>
        {events.length
          ? <ul className="border-t border-gray-100 divide-y divide-gray-100">{events.map(event => <EventRow key={event._id} event={event} />)}</ul>
          : <Empty icon={CalendarDays} title="Nothing on this day" />}
      </Card>
    </div>
  );
};

const Events = () => {
  const isAdmin = useAuthStore(s => s.user?.role === 'admin');
  const [view, setView] = useState('list');
  const [eventType, setEventType] = useState('');
  const [upcoming, setUpcoming] = useState('true');
  const [attempt, setAttempt] = useState(0);

  return (
    <div className={PAGE}>
      <PageHeader title="Events" note="Holidays, exams and other days to know about">
        <RefreshButton onClick={() => setAttempt(count => count + 1)} />
        {isAdmin && <Link to="/events/add" className={PRIMARY}><Plus className="w-4 h-4 mr-2" />Add event</Link>}
      </PageHeader>
      <div className="flex flex-wrap items-center gap-3">
        <Tabs label="Ways to see the events" tabs={[['list', 'List'], ['month', 'Calendar']]} active={view} onChange={setView} />
        <select value={eventType} onChange={event => setEventType(event.target.value)} aria-label="Type" className={SELECT}>
          <option value="">All types</option>
          {EVENT_TYPES.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
        </select>
        {view === 'list' && (
          <select value={upcoming} onChange={event => setUpcoming(event.target.value)} aria-label="Which events" className={SELECT}>
            <option value="true">Coming up</option>
            <option value="">All, with past ones</option>
          </select>
        )}
      </div>
      {view === 'list' ? <List key={attempt} eventType={eventType} upcoming={upcoming} /> : <Month key={attempt} eventType={eventType} />}
    </div>
  );
};

export default Events;
