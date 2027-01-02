// src/components/Money/DirectorForm.jsx
// The boxes for a director's details, used to add one and to change one.

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/courseListAPI';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { ROLES } from '../../utils/money';
import { useFormFields } from '../../utils/useFormFields';
import { FormActions, FormSection, TextField } from '../Common/PageKit';
import { TextArea } from './MoneyKit';

const ADDRESS = [['street', 'Street or area'], ['city', 'Town'], ['state', 'County'], ['zipCode', 'Postal code']];

const start = (director) => ({
  name: director?.name || '', email: director?.email || '', phone: director?.phone || '',
  role: director?.role || 'member', shareholding: director?.shareholding ?? 0, notes: director?.notes || '',
  isActive: String(director?.isActive ?? true),
  ...Object.fromEntries(ADDRESS.map(([key]) => [key, director?.address?.[key] || '']))
});

const check = (form) => {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Enter their name.';
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = 'Enter an email address.';
  if (!form.phone.trim()) errors.phone = 'Enter a phone number.';
  if (!(form.shareholding >= 0 && form.shareholding <= 100)) errors.shareholding = 'Enter a share from 0 to 100.';
  return errors;
};

/** `onSave` sends the director and may throw; `onCancel` leaves the page */
const DirectorForm = ({ director, onSave, onCancel }) => {
  const { form, setErrors, field } = useFormFields(start(director));
  const [isSaving, setIsSaving] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    const errors = check(form);
    setErrors(errors);
    if (Object.keys(errors).length) return toast.error(Object.values(errors)[0]);
    const { street, city, state, zipCode, ...rest } = form;
    setIsSaving(true);
    try {
      await onSave({ ...rest, isActive: form.isActive === 'true', shareholding: Number(form.shareholding), address: { street, city, state, zipCode } });
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="space-y-5">
      <FormSection title="Who they are">
        <TextField {...field('name')} label="Full name" />
        <TextField {...field('role')} label="Role" options={ROLES} />
        <TextField {...field('email')} label="Email" type="email" />
        <TextField {...field('phone')} label="Phone" type="tel" />
        <TextField {...field('shareholding')} label="Share of the college, %" type="number" min="0" max="100" step="0.01" />
        {director && <TextField {...field('isActive')} label="Status" options={[['true', 'Active'], ['false', 'Inactive']]} />}
      </FormSection>
      <FormSection title="Address and notes" note="All optional">
        {ADDRESS.map(([key, label]) => <TextField key={key} {...field(key)} label={label} />)}
        <TextArea {...field('notes')} label="Notes" />
      </FormSection>
      <FormActions>
        <button type="button" onClick={onCancel} className={SECONDARY}>Cancel</button>
        <button type="submit" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : director ? 'Save changes' : 'Add director'}</button>
      </FormActions>
    </form>
  );
};

export default DirectorForm;
