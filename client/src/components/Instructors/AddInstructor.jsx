// src/components/Instructors/AddInstructor.jsx

import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../stores/authStore';
import { useInstructorStore } from '../../stores/instructorStore';
import { PAGE, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { formatInstructorForAPI } from '../../utils/instructorDataFormatter';
import { checkInstructor, toInstructorForm } from '../../utils/instructorForm';
import { checkPassword } from '../../utils/studentForm';
import { useFormFields } from '../../utils/useFormFields';
import { FormActions, FormSection } from '../Common/PageKit';
import PasswordFields from '../Common/PasswordFields';
import { PageHeader } from '../Fees/FeesKit';
import InstructorFields from './InstructorFields';

const AddInstructor = () => {
  const navigate = useNavigate();
  const role = useAuthStore(s => s.user?.role);
  const createInstructor = useInstructorStore(s => s.createInstructor);
  const { form, setForm, field, setErrors } = useFormFields(() => ({
    ...toInstructorForm({ designation: 'Instructor' }), password: '', confirmPassword: ''
  }));
  const [isSaving, setIsSaving] = useState(false);

  if (role !== 'admin') return <Navigate to="/instructors" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = { ...checkInstructor(form), ...checkPassword(form) };
    setErrors(errors);
    if (Object.keys(errors).length) {
      toast.error('Please fix the errors in the form');
      return;
    }
    setIsSaving(true);
    const { confirmPassword: _confirmPassword, ...details } = form;
    const result = await createInstructor(formatInstructorForAPI(details, true));
    setIsSaving(false);
    // The store has shown whether it worked
    if (result.success && result.data) navigate(`/instructors/${result.data._id}`);
  };

  return (
    <div className={PAGE}>
      <PageHeader title="Add instructor" note="They get an employee number when you save." onBack={() => navigate('/instructors')} />
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <InstructorFields field={field} form={form} setForm={setForm}>
          <FormSection title="Password"><PasswordFields field={field} /></FormSection>
        </InstructorFields>
        <FormActions>
          <Link to="/instructors" className={SECONDARY}>Cancel</Link>
          <button type="submit" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Add instructor'}</button>
        </FormActions>
      </form>
    </div>
  );
};

export default AddInstructor;
