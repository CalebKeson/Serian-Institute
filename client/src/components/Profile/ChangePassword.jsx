// src/components/Profile/ChangePassword.jsx

import React, { useState } from 'react';
import { useAuthStore } from '../../stores/authStore';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { useFormFields } from '../../utils/useFormFields';
import { checkPassword } from '../../utils/users';
import { Card } from '../Common/PageKit';
import PasswordFields, { PasswordField } from '../Common/PasswordFields';

const EMPTY = { currentPassword: '', password: '', confirmPassword: '' };

const ChangePassword = () => {
  const changePassword = useAuthStore(state => state.changePassword);
  const { form, setForm, setErrors, field } = useFormFields(EMPTY);
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const close = () => { setForm(EMPTY); setErrors({}); setIsOpen(false); };

  const save = async (submit) => {
    submit.preventDefault();
    const errors = checkPassword(form);
    if (!form.currentPassword) errors.currentPassword = 'Enter the password you use now.';
    else if (!errors.password && form.password === form.currentPassword) errors.password = 'This is the password you use now.';
    setErrors(errors);
    if (Object.keys(errors).length) return;

    setIsSaving(true);
    const { success } = await changePassword({ currentPassword: form.currentPassword, newPassword: form.password });
    setIsSaving(false);
    if (success) close();
  };

  return (
    <Card
      title="Password" note="Used with your email to sign in"
      action={!isOpen && <button type="button" onClick={() => setIsOpen(true)} className={SECONDARY}>Change password</button>}
    >
      {isOpen ? (
        <form onSubmit={save} noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
            <div className="md:col-span-2 md:w-1/2 md:pr-2.5"><PasswordField {...field('currentPassword')} label="Password you use now" autoComplete="current-password" /></div>
            <PasswordFields field={field} />
          </div>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={close} className={SECONDARY}>Cancel</button>
            <button type="submit" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Save password'}</button>
          </div>
        </form>
      ) : <p className="text-sm text-gray-600">Choose one you do not use anywhere else, and do not share it.</p>}
    </Card>
  );
};

export default ChangePassword;
