// src/components/Events/EventForm.jsx
// The boxes for an event, used to add one and to edit one.

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/courseListAPI';
import { getDay } from '../../utils/days';
import { AUDIENCES, EVENT_TYPES } from '../../utils/events';
import { INPUT, LABEL, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { useFormFields } from '../../utils/useFormFields';
import { FormActions, FormSection, TextField } from '../Common/PageKit';

const EVERYONE = 'all';

const start = (event) => ({
  title: event?.title || '',
  description: event?.description || '',
  eventType: event?.eventType || 'academic',
  startDate: getDay(event?.startDate),
  endDate: getDay(event?.endDate),
  isAllDay: event?.isAllDay ?? true,
  startTime: event?.startTime || '09:00',
  endTime: event?.endTime || '17:00',
  location: event?.location || '',
  noClasses: event?.noClasses || false,
  officesClosed: event?.officesClosed || false,
  isPublicHoliday: event?.isPublicHoliday || false,
  forRoles: event?.forRoles?.length ? event.forRoles : [EVERYONE]
});

const check = (form) => {
  const errors = {};
  if (!form.title.trim()) errors.title = 'Enter a title.';
  if (!form.description.trim()) errors.description = 'Say a little about the event.';
  if (!form.startDate) errors.startDate = 'Enter the first day.';
  if (form.endDate && form.endDate < form.startDate) errors.endDate = 'The last day is before the first.';
  if (!form.isAllDay) {
    if (!form.startTime) errors.startTime = 'Enter when it starts.';
    if (!form.endTime) errors.endTime = 'Enter when it ends.';
    const isOneDay = !form.endDate || form.endDate === form.startDate;
    if (!errors.startTime && !errors.endTime && isOneDay && form.endTime <= form.startTime) errors.endTime = 'It ends before it starts.';
  }
  if (!form.forRoles.length) errors.forRoles = 'Choose who it is for.';
  return errors;
};

/** `onSave` sends the event and may throw; `onCancel` leaves the page */
const EventForm = ({ event, onSave, onCancel }) => {
  const { form, setForm, setErrors, field } = useFormFields(start(event));
  const [isSaving, setIsSaving] = useState(false);
  const set = (changes) => setForm(previous => ({ ...previous, ...changes }));

  const tick = (label, isTicked, onChange) => (
    <label key={label} className="flex items-center gap-2.5 text-sm text-gray-700">
      <input type="checkbox" checked={isTicked} onChange={change => onChange(change.target.checked)} className="h-4 w-4 accent-blue-600" />
      {label}
    </label>
  );
  const flag = (name, label) => tick(label, form[name], isTicked => set({ [name]: isTicked }));

  // "Everyone" stands alone; choosing a group takes it away
  const chooseRole = (role, isTicked) => {
    const others = form.forRoles.filter(key => key !== role && key !== EVERYONE);
    set({ forRoles: role === EVERYONE ? (isTicked ? [EVERYONE] : []) : isTicked ? [...others, role] : others });
    setErrors(previous => ({ ...previous, forRoles: '' }));
  };

  const save = async (submit) => {
    submit.preventDefault();
    const errors = check(form);
    if (Object.keys(errors).length) {
      setErrors(errors);
      return toast.error(Object.values(errors)[0]);
    }
    const { startTime, endTime, ...rest } = form;
    setIsSaving(true);
    try {
      await onSave({
        ...rest, title: form.title.trim(), description: form.description.trim(), location: form.location.trim(),
        endDate: form.endDate || form.startDate, ...(!form.isAllDay && { startTime, endTime })
      });
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  const { error: descriptionError, ...description } = field('description');
  const { error: rolesError } = field('forRoles');

  return (
    <form onSubmit={save} noValidate className="space-y-5">
      <FormSection title="The event">
        <TextField {...field('title')} label="Title" maxLength={200} placeholder="Such as Graduation ceremony" />
        <TextField {...field('eventType')} label="Type" options={EVENT_TYPES.map(({ key, label, note }) => [key, `${label} (${note})`])} />
        <div className="md:col-span-2">
          <label htmlFor="description" className={LABEL}>Description</label>
          <textarea
            {...description} id="description" rows={4} maxLength={2000} aria-invalid={descriptionError ? true : undefined}
            className={`${INPUT} !h-auto py-2 ${descriptionError ? '!border-red-500' : ''}`}
          />
          {descriptionError && <p className="mt-1 text-sm text-red-600">{descriptionError}</p>}
        </div>
      </FormSection>
      <FormSection title="When and where">
        <TextField {...field('startDate')} label="First day" type="date" />
        <TextField {...field('endDate')} label="Last day" type="date" min={form.startDate} hint="Leave empty if it is one day" />
        <div className="md:col-span-2">{flag('isAllDay', 'It lasts all day')}</div>
        {!form.isAllDay && (
          <>
            <TextField {...field('startTime')} label="Starts at" type="time" />
            <TextField {...field('endTime')} label="Ends at" type="time" />
          </>
        )}
        <TextField {...field('location')} label="Place (optional)" className="md:col-span-2" placeholder="Such as Main hall" />
      </FormSection>
      <FormSection title="Who it affects" note="Those it is for get a notification">
        <div role="group" aria-label="Who it is for" className="space-y-3">
          <p className="text-sm font-medium text-gray-700">Who it is for</p>
          {tick('Everyone', form.forRoles.includes(EVERYONE), isTicked => chooseRole(EVERYONE, isTicked))}
          {AUDIENCES.map(([key, label]) => tick(label, form.forRoles.includes(key), isTicked => chooseRole(key, isTicked)))}
          {rolesError && <p className="text-sm text-red-600">{rolesError}</p>}
        </div>
        <div role="group" aria-label="What it stops" className="space-y-3">
          <p className="text-sm font-medium text-gray-700">What it stops</p>
          {flag('noClasses', 'No classes')}
          {flag('officesClosed', 'Offices closed')}
          {flag('isPublicHoliday', 'It is a public holiday')}
        </div>
      </FormSection>
      <FormActions>
        <button type="button" onClick={onCancel} className={SECONDARY}>Cancel</button>
        <button type="submit" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : event ? 'Save changes' : 'Add event'}</button>
      </FormActions>
    </form>
  );
};

export default EventForm;
