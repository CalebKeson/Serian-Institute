// src/pages/Events/EditEvent.jsx

import React, { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router';
import toast from 'react-hot-toast';
import { FormOutline, NotFound } from '../../components/Common/PageKit';
import EventForm from '../../components/Events/EventForm';
import { PageHeader } from '../../components/Fees/FeesKit';
import { eventAPI } from '../../services/eventAPI';
import { PAGE } from '../../utils/feesStyles';
import { useSection } from '../../utils/useSection';

const EditEvent = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: event, failed } = useSection(useCallback(async () => (await eventAPI.getEvent(id)).data.data, [id]));
  const goBack = () => navigate(`/events/${id}`, { replace: true });
  const save = async (changes) => {
    await eventAPI.updateEvent(id, changes);
    toast.success('Event saved');
    goBack();
  };

  if (failed) return <NotFound title="This event could not be opened" to="/events" linkText="Back to events" />;
  return (
    <div className={PAGE}>
      <PageHeader title="Edit event" note={event?.title} onBack={goBack} />
      {event ? <EventForm event={event} onSave={save} onCancel={goBack} /> : <FormOutline sections={[2, 4, 4]} />}
    </div>
  );
};

export default EditEvent;
