// src/components/Users/UserForm.jsx
// A window to add a login, or to change one.

import React, { useState } from 'react';
import { Link } from 'react-router';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/courseListAPI';
import { userAPI } from '../../services/userAPI';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { useFormFields } from '../../utils/useFormFields';
import { checkPassword, EMAIL, getRole, ROLES } from '../../utils/users';
import { Dialog, TextField } from '../Common/PageKit';
import PasswordFields from '../Common/PasswordFields';

// These need a profile as well as a login. Their own forms save both together.
const PROFILE_FORMS = { student: '/students/add', instructor: '/instructors/add' };

const start = (user) => ({
  name: user?.name || '', email: user?.email || '', role: user?.role || 'receptionist',
  isActive: String(user?.isActive ?? true), password: '', confirmPassword: ''
});

/** Without `user` it adds a new one. `isMe` is for the person signed in. */
const UserForm = ({ user, isMe, onClose, onSaved }) => {
  const { form, setErrors, field } = useFormFields(start(user));
  const [hasPassword, setHasPassword] = useState(!user);
  const [isSaving, setIsSaving] = useState(false);

  const profileForm = !user && PROFILE_FORMS[form.role];
  const needsProfile = user && form.role !== user.role && PROFILE_FORMS[form.role];
  // A past student may have no email, and cannot sign in without one
  const mayLackEmail = form.role === 'student' && !user?.email;

  const save = async (submit) => {
    submit.preventDefault();
    const email = form.email.trim();
    const errors = hasPassword ? checkPassword(form) : {};
    if (!form.name.trim()) errors.name = 'Enter the name.';
    if (email ? !EMAIL.test(email) : !mayLackEmail) errors.email = email ? 'Check the email address.' : 'Enter an email address.';
    setErrors(errors);
    if (Object.keys(errors).length) return;

    setIsSaving(true);
    const answers = {
      name: form.name.trim(), role: form.role, isActive: form.isActive === 'true',
      ...(email && { email }), ...(hasPassword && { password: form.password })
    };
    try {
      await (user ? userAPI.update(user._id, answers) : userAPI.create(answers));
      toast.success(user ? 'Changes saved' : `${answers.name} can now sign in`);
      onSaved();
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      title={user ? 'Change user' : 'Add user'} width="max-w-2xl" onClose={onClose}
      footer={(
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          {profileForm
            ? <Link to={profileForm} className={PRIMARY}>Open the {form.role} form</Link>
            : <button type="submit" form="user-form" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Save'}</button>}
        </>
      )}
    >
      <form id="user-form" onSubmit={save} noValidate className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
        <TextField {...field('role')} label="Role" options={ROLES} hint={isMe ? 'You cannot change your own role' : getRole(form.role).note} disabled={isMe} />
        {profileForm ? (
          <p className="md:col-span-2 text-sm text-gray-700">
            {form.role === 'student' ? 'A student' : 'An instructor'} needs more than a login. Their own form saves the login and their details together.
          </p>
        ) : (
          <>
            <TextField
              {...field('isActive')} label="Can sign in" options={[['true', 'Yes'], ['false', 'No, the account is switched off']]}
              disabled={isMe} hint={isMe ? 'You cannot switch off your own account' : undefined}
            />
            <TextField {...field('name')} label="Name" maxLength={50} />
            <TextField {...field('email')} label={mayLackEmail ? 'Email (they cannot sign in without one)' : 'Email'} type="email" />
            {needsProfile && (
              <p className="md:col-span-2 text-sm text-gray-700">This only works if {user.name} already has {form.role === 'student' ? 'a student' : 'an instructor'} profile.</p>
            )}
            {user && (
              <div className="md:col-span-2">
                <button type="button" onClick={() => setHasPassword(!hasPassword)} aria-expanded={hasPassword} className={SECONDARY}>
                  {hasPassword ? 'Keep the old password' : 'Give them a new password'}
                </button>
              </div>
            )}
            {hasPassword && <PasswordFields field={field} />}
          </>
        )}
      </form>
    </Dialog>
  );
};

export default UserForm;
