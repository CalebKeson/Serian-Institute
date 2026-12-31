// src/pages/Events/AddEvent.jsx

import React from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import EventForm from '../../components/Events/EventForm';
import { PageHeader } from '../../components/Fees/FeesKit';
import { eventAPI } from '../../services/eventAPI';
import { PAGE } from '../../utils/feesStyles';

const AddEvent = () => {
  const navigate = useNavigate();
  const goBack = () => navigate('/events');
  const save = async (event) => {
    const { data } = await eventAPI.createEvent(event);
    toast.success('Event added');
    navigate(`/events/${data.data._id}`, { replace: true });
  };

  return (
    <div className={PAGE}>
      <PageHeader title="Add event" onBack={goBack} />
      <EventForm onSave={save} onCancel={goBack} />
    </div>
  );
};

export default AddEvent;
