// src/components/Requests/RequestForm.jsx
// A window to write down what a visitor came for, or to correct it.

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/courseListAPI';
import { requestAPI } from '../../services/requestAPI';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { DEPARTMENTS, PRIORITIES, PURPOSES } from '../../utils/requests';
import { useFormFields } from '../../utils/useFormFields';
import { Dialog, TextField } from '../Common/PageKit';
import { TextArea } from '../Money/MoneyKit';

const MOST = 500;
const EMAIL = /^\S+@\S+\.\S+$/;

const start = (request) => ({
  visitorName: request?.visitorName || '',
  visitorPhone: request?.visitorPhone || '',
  visitorEmail: request?.visitorEmail || '',
  purpose: request?.purpose || 'Admission Inquiry',
  department: request?.department || 'Admissions',
  priority: request?.priority || 'medium',
  description: request?.description || ''
});

/** Without `request` it makes a new one. `onSaved` is given the saved request. */
const RequestForm = ({ request, onClose, onSaved }) => {
  const { form, setErrors, field } = useFormFields(start(request));
  const [isSaving, setIsSaving] = useState(false);

  const save = async (submit) => {
    submit.preventDefault();
    const errors = {};
    if (!form.visitorName.trim()) errors.visitorName = 'Enter the name.';
    if (!form.visitorPhone.trim()) errors.visitorPhone = 'Enter a phone number.';
    if (form.visitorEmail.trim() && !EMAIL.test(form.visitorEmail.trim())) errors.visitorEmail = 'Check the email address.';
    if (!form.description.trim()) errors.description = 'Say what they need.';
    setErrors(errors);
    if (Object.keys(errors).length) return;

    setIsSaving(true);
    try {
      const { data } = await (request ? requestAPI.update(request._id, form) : requestAPI.create(form));
      toast.success(request ? 'Changes saved' : 'Request saved');
      onSaved(data.data);
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      title={request ? 'Correct the details' : 'New visitor request'} width="max-w-2xl" onClose={onClose}
      footer={(
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button type="submit" form="request-form" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Save'}</button>
        </>
      )}
    >
      <form id="request-form" onSubmit={save} noValidate className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
        <TextField {...field('visitorName')} label="Name" />
        <TextField {...field('visitorPhone')} label="Phone number" type="tel" />
        <TextField {...field('visitorEmail')} label="Email (optional)" type="email" />
        <TextField {...field('purpose')} label="What they came for" options={PURPOSES} />
        <TextField {...field('department')} label="Department" options={DEPARTMENTS} />
        <TextField {...field('priority')} label="How urgent" options={PRIORITIES} />
        <TextArea {...field('description')} label={`Details (${form.description.length} of ${MOST} letters)`} maxLength={MOST} />
      </form>
    </Dialog>
  );
};

export default RequestForm;
