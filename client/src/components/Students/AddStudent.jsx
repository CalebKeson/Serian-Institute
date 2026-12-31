// src/components/Students/AddStudent.jsx

import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../stores/authStore';
import { useStudentStore } from '../../stores/studentStore';
import { CARD, PAGE, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { formatStudentForAPI } from '../../utils/studentDataFormatter';
import { checkPassword, checkStudent, EMPTY_STUDENT } from '../../utils/studentForm';
import { useFormFields } from '../../utils/useFormFields';
import { FormActions, FormSection } from '../Common/PageKit';
import PasswordFields from '../Common/PasswordFields';
import { PageHeader } from '../Fees/FeesKit';
import ReferralSelector from '../Referral/ReferralSelector';
import StudentFields from './StudentFields';

const AddStudent = () => {
  const navigate = useNavigate();
  const role = useAuthStore(s => s.user?.role);
  const createStudent = useStudentStore(s => s.createStudent);
  const { form, field, setErrors } = useFormFields({ ...EMPTY_STUDENT, password: '', confirmPassword: '' });
  const [referrer, setReferrer] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  // Less may be known about a past student, and nobody is notified
  const [isPast, setIsPast] = useState(false);

  if (role !== 'admin') return <Navigate to="/students" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = { ...checkStudent(form, isPast), ...(!isPast && checkPassword(form)) };
    setErrors(errors);
    if (Object.keys(errors).length) {
      toast.error('Please fix the errors in the form');
      return;
    }

    setIsSaving(true);
    const { confirmPassword: _confirmPassword, ...details } = form;
    const result = await createStudent({
      ...formatStudentForAPI(details, true),
      ...(referrer?.referrerCode && { referralCode: referrer.referrerCode }),
      ...(isPast && { isHistoricalRecord: true, password: undefined })
    });
    setIsSaving(false);
    // The store has shown whether it worked
    if (result.success && result.data) navigate(`/students/${result.data._id}`);
  };

  return (
    <div className={PAGE}>
      <PageHeader
        title="Add student" onBack={() => navigate('/students')}
        note="They get an admission number, such as SBTC/PLB/001/2025, when you enroll them in a course."
      />
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className={`${CARD} p-5`}>
          <label className="inline-flex items-center gap-2.5 text-sm font-medium text-gray-900">
            <input
              type="checkbox" checked={isPast} className="h-4 w-4 accent-blue-600"
              onChange={event => { setIsPast(event.target.checked); setErrors({}); }}
            />
            This is a past student
          </label>
          <p className="mt-1 pl-6.5 text-sm text-gray-600">
            {isPast
              ? 'Only the name and gender are needed. Nobody is notified and no password is set. If you add their email, they can set a password with "Forgot password". Give the date they joined when you enroll them.'
              : 'Tick this when entering someone from before the system was in use.'}
          </p>
        </div>

        <StudentFields field={field} isPast={isPast} />

        <FormSection title="Who referred them">
          <ReferralSelector
            value={referrer} onChange={setReferrer} label="Referred by (optional)" placeholder="Search by name or code" allowCreate
          />
        </FormSection>

        {!isPast && <FormSection title="Password" note="They sign in with their email address and this."><PasswordFields field={field} /></FormSection>}

        <FormActions>
          <Link to="/students" className={SECONDARY}>Cancel</Link>
          <button type="submit" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Add student'}</button>
        </FormActions>
      </form>
    </div>
  );
};

export default AddStudent;
