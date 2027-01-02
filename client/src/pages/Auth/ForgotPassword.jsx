// src/pages/Auth/ForgotPassword.jsx

import React, { useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { TextField } from '../../components/Common/PageKit';
import AuthCard from '../../components/Public/AuthCard';
import SEO from '../../components/SEO/SEO';
import { useAuthStore } from '../../stores/authStore';
import { SITE } from '../../utils/college';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { useFormFields } from '../../utils/useFormFields';
import { EMAIL } from '../../utils/users';

const ForgotPassword = () => {
  const requestPasswordReset = useAuthStore(state => state.requestPasswordReset);
  const { form, setErrors, field } = useFormFields({ email: '' });
  const [isSent, setIsSent] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const email = form.email.trim();

  const send = async (event) => {
    event?.preventDefault();
    if (!EMAIL.test(email)) return setErrors({ email: 'Check the email address.' });
    setIsBusy(true);
    const { success } = await requestPasswordReset(email); // it also shows what happened
    setIsBusy(false);
    if (success) setIsSent(true);
  };

  return (
    <AuthCard
      title={isSent ? 'Check your email' : 'Forgot your password?'}
      note={isSent ? `If ${email} has an account, we sent it a link to make a new password. The link works for 5 minutes.` : 'Type your email and we will send you a link to make a new one.'}
    >
      <SEO title="Forgot your password" url={`${SITE}/forgot-password`} />
      {isSent ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => send()} disabled={isBusy} className={SECONDARY}>{isBusy ? 'Sending…' : 'Send it again'}</button>
          <button type="button" onClick={() => setIsSent(false)} className={SECONDARY}>Use another email</button>
        </div>
      ) : (
        <form onSubmit={send} noValidate className="space-y-5">
          <TextField {...field('email')} label="Email" type="email" autoComplete="email" />
          <button type="submit" disabled={isBusy} className={`${PRIMARY} w-full !h-12 !text-base`}>{isBusy ? 'Sending…' : 'Send the link'}</button>
        </form>
      )}
      <Link to="/login" className="mt-7 inline-flex items-center text-sm font-medium text-blue-700 hover:underline"><ArrowLeft className="w-4 h-4 mr-1.5" />Back to log in</Link>
    </AuthCard>
  );
};

export default ForgotPassword;
