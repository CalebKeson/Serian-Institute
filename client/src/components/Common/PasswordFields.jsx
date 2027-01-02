// src/components/Common/PasswordFields.jsx
// A new password, typed twice.

import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { ICON_BUTTON } from '../../utils/feesStyles';
import { TextField } from './PageKit';

export const PasswordField = (props) => {
  const [isShown, setIsShown] = useState(false);
  const Icon = isShown ? EyeOff : Eye;
  const label = isShown ? 'Hide password' : 'Show password';
  return (
    <TextField
      autoComplete="new-password" {...props} type={isShown ? 'text' : 'password'}
      end={<button type="button" onClick={() => setIsShown(!isShown)} aria-label={label} title={label} className={ICON_BUTTON}><Icon className="w-4 h-4" /></button>}
    />
  );
};

/** `field` comes from useFormFields */
const PasswordFields = ({ field }) => {
  const first = field('password');
  const second = field('confirmPassword');
  const isShort = first.value && first.value.length < 6;
  const isDifferent = first.value && second.value && first.value !== second.value;
  return (
    <>
      <PasswordField {...first} label="Password *" hint="At least 6 characters" error={isShort ? 'Use at least 6 characters' : first.error} />
      <PasswordField {...second} label="Password again *" error={isDifferent ? 'The passwords do not match' : second.error} />
    </>
  );
};

export default PasswordFields;
