// src/components/Events/EventRow.jsx
// One event in a list. The whole row opens it.

import React from 'react';
import { Link } from 'react-router';
import { Clock, MapPin } from 'lucide-react';
import { getDay, nameDay } from '../../utils/days';
import { getEffects, getEventStage, getEventType, nameDates, nameHours } from '../../utils/events';
import { Badge } from '../Common/PageKit';

const EventRow = ({ event }) => {
  const { label, badge } = getEventType(event.eventType);
  const day = getDay(event.startDate);
  const stage = getEventStage(event);
  return (
    <li>
      <Link to={`/events/${event._id}`} className="flex gap-4 px-5 py-4 hover:bg-gray-50">
        <span aria-hidden="true" className={`h-14 w-14 rounded-xl flex flex-col items-center justify-center flex-shrink-0 ${badge}`}>
          <span className="text-lg font-semibold leading-none">{Number(day.slice(8))}</span>
          <span className="mt-1 text-xs font-medium">{nameDay(day, { month: 'short' })}</span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-gray-900 break-words">{event.title}</p>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
            <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-gray-400" />{nameDates(event)}, {nameHours(event)}</span>
            {event.location && <span className="flex items-center gap-1.5 min-w-0"><MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />{event.location}</span>}
          </p>
          <p className="mt-2 flex flex-wrap gap-1.5">
            <Badge label={label} color={badge} />
            {stage.label !== 'Coming up' && <Badge {...stage} />}
            {getEffects(event).map(effect => <Badge key={effect} label={effect} color="bg-yellow-100 text-yellow-800" />)}
          </p>
        </div>
      </Link>
    </li>
  );
};

export default EventRow;
