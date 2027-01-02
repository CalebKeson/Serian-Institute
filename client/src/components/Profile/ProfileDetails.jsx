// src/components/Profile/ProfileDetails.jsx
// The person's own details, to read and to change.

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Edit } from 'lucide-react';
import { getErrorMessage } from '../../services/courseListAPI';
import { userAPI } from '../../services/userAPI';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { useFormFields } from '../../utils/useFormFields';
import { EMAIL } from '../../utils/users';
import { Card, Facts, TextField } from '../Common/PageKit';
import { TextArea } from '../Money/MoneyKit';

const FIELDS = ['name', 'email', 'phone', 'address', 'bio'];
const start = (user) => Object.fromEntries(FIELDS.map(name => [name, user[name] || '']));

/** `onSaved` is given the saved account */
const ProfileDetails = ({ user, onSaved }) => {
  const { form, setForm, setErrors, field } = useFormFields(start(user));
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const open = () => { setForm(start(user)); setErrors({}); setIsEditing(true); };

  const save = async (submit) => {
    submit.preventDefault();
    const errors = {};
    if (!form.name.trim()) errors.name = 'Enter your name.';
    if (!EMAIL.test(form.email.trim())) errors.email = 'Check the email address.';
    setErrors(errors);
    if (Object.keys(errors).length) return;

    setIsSaving(true);
    try {
      const { data } = await userAPI.updateProfile(form);
      toast.success('Changes saved');
      onSaved(data.data);
      setIsEditing(false);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
    setIsSaving(false);
  };

  return (
    <Card title="My details" action={!isEditing && <button type="button" onClick={open} className={SECONDARY}><Edit className="w-4 h-4 mr-2" />Change</button>}>
      {isEditing ? (
        <form onSubmit={save} noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
            <TextField {...field('name')} label="Name" maxLength={50} autoComplete="name" />
            <TextField {...field('email')} label="Email" type="email" autoComplete="email" hint="You sign in with this" />
            <TextField {...field('phone')} label="Phone (optional)" type="tel" autoComplete="tel" />
            <TextField {...field('address')} label="Address (optional)" />
            <TextArea {...field('bio')} label="About you (optional)" maxLength={500} />
          </div>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setIsEditing(false)} className={SECONDARY}>Cancel</button>
            <button type="submit" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Save changes'}</button>
          </div>
        </form>
      ) : (
        <>
          <Facts items={[['Name', user.name], ['Email', user.email], ['Phone', user.phone], ['Address', user.address]]} />
          {user.bio && <div className="mt-4"><Facts columns="" items={[['About you', user.bio]]} /></div>}
        </>
      )}
    </Card>
  );
};

export default ProfileDetails;
