// src/pages/Events/EventDetails.jsx

import React, { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Edit, Printer, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge, Card, ConfirmDelete, Facts, NotFound, ProfileOutline } from '../../components/Common/PageKit';
import { PageHeader } from '../../components/Fees/FeesKit';
import { getErrorMessage } from '../../services/courseListAPI';
import { eventAPI } from '../../services/eventAPI';
import { useAuthStore } from '../../stores/authStore';
import { nameDay } from '../../utils/days';
import { getEffects, getEventStage, getEventType, nameAudience, nameDates, nameHours } from '../../utils/events';
import { DANGER, PAGE, SECONDARY } from '../../utils/feesStyles';
import { useSection } from '../../utils/useSection';

const EventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isAdmin = useAuthStore(s => s.user?.role === 'admin');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const { data: event, failed } = useSection(useCallback(async () => (await eventAPI.getEvent(id)).data.data, [id]));
  const goBack = () => navigate('/events');

  if (failed) return <NotFound title="This event could not be opened" to="/events" linkText="Back to events" />;
  if (event?._id !== id) return <ProfileOutline title="Event" onBack={goBack} />;

  const remove = async () => {
    setIsBusy(true);
    try {
      await eventAPI.deleteEvent(id);
      toast.success('Event deleted');
      navigate('/events', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsBusy(false);
    }
  };

  const { label, badge } = getEventType(event.eventType);
  const effects = getEffects(event);
  return (
    <div className={PAGE}>
      <PageHeader title="Event" note={nameDates(event)} onBack={goBack}>
        <button type="button" onClick={() => window.print()} className={SECONDARY}><Printer className="w-4 h-4 mr-2" />Print</button>
        {isAdmin && (
          <>
            <Link to={`/events/edit/${id}`} className={`${SECONDARY} no-print`}><Edit className="w-4 h-4 mr-2" />Edit</Link>
            <button type="button" onClick={() => setIsDeleting(true)} className={DANGER}><Trash2 className="w-4 h-4 mr-2" />Delete</button>
          </>
        )}
      </PageHeader>
      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap gap-1.5"><Badge label={label} color={badge} /><Badge {...getEventStage(event)} /></div>
          <h2 className="mt-3 text-xl font-semibold text-gray-900 break-words">{event.title}</h2>
          <p className="mt-3 text-gray-700 whitespace-pre-line break-words">{event.description}</p>
        </Card>
        <Card title="Details">
          <Facts
            columns="sm:grid-cols-2 lg:grid-cols-1"
            items={[
              ['Dates', nameDates(event)], ['Time', nameHours(event)], ['Place', event.location],
              ['For', nameAudience(event.forRoles)], ['What it stops', effects.length ? effects.join(', ') : 'Nothing'],
              ['Added by', [event.createdBy?.name, nameDay(event.createdAt)].filter(Boolean).join(', ')]
            ]}
          />
        </Card>
      </div>
      {isDeleting && (
        <ConfirmDelete title="Delete event" onCancel={() => setIsDeleting(false)} onConfirm={remove} isBusy={isBusy}>
          <p>Delete <strong>{event.title}</strong>? This cannot be undone, and those it was for are told it was cancelled.</p>
        </ConfirmDelete>
      )}
    </div>
  );
};

export default EventDetails;
