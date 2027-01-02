// src/components/Referral/ReferrerForm.jsx
// A window to add a referrer, or to change one.

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/courseListAPI';
import { referralAPI } from '../../services/referralAPI';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { TYPES } from '../../utils/referrers';
import { useFormFields } from '../../utils/useFormFields';
import { Dialog, TextField } from '../Common/PageKit';
import { TextArea } from '../Money/MoneyKit';

const start = (referrer) => ({
  referrerName: referrer?.referrerName || '',
  referrerType: referrer?.referrerType || 'agent',
  bonusPerStudent: referrer?.bonusPerStudent ?? '',
  referrerContact: referrer?.referrerContact || '',
  referrerEmail: referrer?.referrerEmail || '',
  referrerDepartment: referrer?.referrerDepartment || '',
  isActive: String(referrer?.isActive ?? true),
  notes: referrer?.notes || ''
});

/** Without `referrer` it adds a new one */
const ReferrerForm = ({ referrer, onClose, onSaved }) => {
  const { form, setErrors, field } = useFormFields(start(referrer));
  const [isSaving, setIsSaving] = useState(false);

  const save = async (submit) => {
    submit.preventDefault();
    const errors = {};
    const email = form.referrerEmail.trim();
    if (!form.referrerName.trim()) errors.referrerName = 'Enter the name.';
    if (Number(form.bonusPerStudent) < 0) errors.bonusPerStudent = 'The bonus cannot be less than 0.';
    if (email && !/^\S+@\S+\.\S+$/.test(email)) errors.referrerEmail = 'Check the email address.';
    setErrors(errors);
    if (Object.keys(errors).length) return;

    setIsSaving(true);
    const answers = { ...form, bonusPerStudent: Number(form.bonusPerStudent) || 0, isActive: form.isActive === 'true' };
    try {
      const { data } = await (referrer ? referralAPI.update(referrer._id, answers) : referralAPI.create(answers));
      toast.success(data.message);
      onSaved();
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      title={referrer ? 'Change referrer' : 'Add referrer'} width="max-w-2xl" onClose={onClose}
      footer={(
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button type="submit" form="referrer-form" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Save'}</button>
        </>
      )}
    >
      <form id="referrer-form" onSubmit={save} noValidate className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
        <TextField {...field('referrerName')} label="Name" placeholder="A person, a page or an advert" />
        <TextField {...field('referrerType')} label="Type" options={TYPES} />
        <TextField
          {...field('bonusPerStudent')} label="Bonus for each student (KSh)" type="number" min="0" inputMode="numeric" placeholder="0"
          hint={referrer?.totalReferrals ? 'A change also counts for the students already sent' : 'Leave empty if there is none'}
        />
        <TextField {...field('isActive')} label="Status" options={[['true', 'Active'], ['false', 'Inactive']]} hint="Inactive ones are not offered when adding a student" />
        <TextField {...field('referrerContact')} label="Phone (optional)" type="tel" />
        <TextField {...field('referrerEmail')} label="Email (optional)" type="email" />
        <TextField {...field('referrerDepartment')} label="Department (optional)" />
        <TextArea {...field('notes')} label="Notes (optional)" rows={2} maxLength={500} />
      </form>
    </Dialog>
  );
};

export default ReferrerForm;
