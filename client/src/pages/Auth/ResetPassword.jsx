// src/pages/Auth/ResetPassword.jsx
// Opened from the link in the email.

import React, { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import PasswordFields from '../../components/Common/PasswordFields';
import AuthCard from '../../components/Public/AuthCard';
import SEO from '../../components/SEO/SEO';
import { authAPI } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { SITE } from '../../utils/college';
import { PRIMARY } from '../../utils/feesStyles';
import { useFormFields } from '../../utils/useFormFields';
import { useSection } from '../../utils/useSection';
import { checkPassword } from '../../utils/users';

/** Nothing when the link no longer works. Throws when it could not be checked. */
const checkLink = async (token) => {
  try {
    return { email: (await authAPI.validateResetToken(token)).data.data.email };
  } catch (error) {
    if (error.response?.status === 400) return {};
    throw error;
  }
};

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const resetPassword = useAuthStore(state => state.resetPassword);
  const { form, setErrors, field } = useFormFields({ password: '', confirmPassword: '' });
  const [isBusy, setIsBusy] = useState(false);
  const { data: link, failed, reload } = useSection(useCallback(() => checkLink(token), [token]));

  const save = async (event) => {
    event.preventDefault();
    const errors = checkPassword(form);
    setErrors(errors);
    if (Object.keys(errors).length) return;
    setIsBusy(true);
    const { success } = await resetPassword(token, form.password); // it also shows what happened
    if (success) return navigate('/login');
    setIsBusy(false);
  };

  const seo = <SEO title="Make a new password" url={`${SITE}/login`} />;
  if (failed) {
    return (
      <AuthCard title="We could not check your link" note="Check your connection and try again.">
        {seo}
        <button type="button" onClick={reload} className={`${PRIMARY} w-full !h-12 !text-base`}>Try again</button>
      </AuthCard>
    );
  }
  if (!link) {
    return (
      <AuthCard title="Make a new password">
        {seo}
        <div role="status" className="space-y-5 animate-pulse">
          <span className="sr-only">Checking the link</span>
          {[0, 1, 2].map(row => <div key={row} className="h-11 rounded-lg bg-gray-200" />)}
        </div>
      </AuthCard>
    );
  }
  if (!link.email) {
    return (
      <AuthCard title="This link no longer works" note="A link works for 5 minutes, and only once. Ask for a new one.">
        {seo}
        <Link to="/forgot-password" className={`${PRIMARY} w-full !h-12 !text-base`}>Send me a new link</Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Make a new password" note={`For ${link.email}`}>
      {seo}
      <form onSubmit={save} noValidate className="space-y-5">
        <PasswordFields field={field} />
        <button type="submit" disabled={isBusy} className={`${PRIMARY} w-full !h-12 !text-base`}>{isBusy ? 'Saving…' : 'Save the password'}</button>
      </form>
    </AuthCard>
  );
};

export default ResetPassword;
