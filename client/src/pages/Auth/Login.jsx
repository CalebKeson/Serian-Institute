// src/pages/Auth/Login.jsx

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { TextField } from '../../components/Common/PageKit';
import { PasswordField } from '../../components/Common/PasswordFields';
import AuthCard from '../../components/Public/AuthCard';
import SEO from '../../components/SEO/SEO';
import { useAuthStore } from '../../stores/authStore';
import { SITE } from '../../utils/college';
import { PRIMARY } from '../../utils/feesStyles';
import { useFormFields } from '../../utils/useFormFields';
import { EMAIL } from '../../utils/users';

const KEY = 'rememberedEmail';

const Login = () => {
  const navigate = useNavigate();
  const login = useAuthStore(state => state.login);
  const { form, setErrors, field } = useFormFields({ email: localStorage.getItem(KEY) || '', password: '' });
  const [isRemembered, setIsRemembered] = useState(Boolean(localStorage.getItem(KEY)));
  const [isBusy, setIsBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const email = form.email.trim();
    const errors = {};
    if (!EMAIL.test(email)) errors.email = 'Check the email address.';
    if (!form.password) errors.password = 'Enter your password.';
    setErrors(errors);
    if (Object.keys(errors).length) return;

    setIsBusy(true);
    const result = await login(email, form.password); // it also shows what happened
    if (result?.success) {
      if (isRemembered) localStorage.setItem(KEY, email);
      else localStorage.removeItem(KEY);
      return navigate('/dashboard');
    }
    setIsBusy(false);
    setErrors({ password: result?.message || 'We could not sign you in. Please try again.' });
  };

  return (
    <AuthCard title="Welcome back" note="Log in to your Serian College account.">
      <SEO title="Log in" url={`${SITE}/login`} />
      <form onSubmit={submit} noValidate className="space-y-5">
        <TextField {...field('email')} label="Email" type="email" autoComplete="email" />
        <PasswordField {...field('password')} label="Password" autoComplete="current-password" />
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <label className="flex items-center gap-2 text-gray-700">
            <input type="checkbox" checked={isRemembered} onChange={event => setIsRemembered(event.target.checked)} className="h-4 w-4" />Remember my email
          </label>
          <Link to="/forgot-password" className="font-medium text-blue-700 hover:underline">Forgot your password?</Link>
        </div>
        <button type="submit" disabled={isBusy} className={`${PRIMARY} w-full !h-12 !text-base`}>{isBusy ? 'Logging in…' : 'Log in'}</button>
      </form>
    </AuthCard>
  );
};

export default Login;
