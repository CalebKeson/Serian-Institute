// src/components/Instructors/EditInstructor.jsx

import React, { useCallback, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import toast from 'react-hot-toast';
import { instructorAPI } from '../../services/instructorAPI';
import { useAuthStore } from '../../stores/authStore';
import { useInstructorStore } from '../../stores/instructorStore';
import { PAGE, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { formatInstructorForAPI } from '../../utils/instructorDataFormatter';
import { checkInstructor, toInstructorForm } from '../../utils/instructorForm';
import { useFormFields } from '../../utils/useFormFields';
import { useSection } from '../../utils/useSection';
import { FormActions, FormOutline, NotFound } from '../Common/PageKit';
import { PageHeader } from '../Fees/FeesKit';
import InstructorFields from './InstructorFields';

const Form = ({ instructor }) => {
  const navigate = useNavigate();
  const updateInstructor = useInstructorStore(s => s.updateInstructor);
  const { form, setForm, field, setErrors } = useFormFields(() => toInstructorForm(instructor));
  const [isSaving, setIsSaving] = useState(false);
  const profile = `/instructors/${instructor._id}`;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = checkInstructor(form);
    setErrors(errors);
    if (Object.keys(errors).length) {
      toast.error('Please fix the errors in the form');
      return;
    }
    setIsSaving(true);
    const result = await updateInstructor(instructor._id, formatInstructorForAPI(form, false));
    setIsSaving(false);
    // The store has shown whether it worked
    if (result.success) navigate(profile);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <InstructorFields field={field} form={form} setForm={setForm} id={instructor._id} />
      <FormActions>
        <Link to={profile} className={SECONDARY}>Cancel</Link>
        <button type="submit" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Save changes'}</button>
      </FormActions>
    </form>
  );
};

const EditInstructor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const role = useAuthStore(s => s.user?.role);
  const { data: instructor, failed } = useSection(useCallback(async () => (await instructorAPI.getInstructor(id)).data.data, [id]));

  if (role !== 'admin') return <Navigate to="/instructors" replace />;
  if (failed) return <NotFound title="This instructor could not be opened" to="/instructors" linkText="Back to instructors" />;
  return (
    <div className={PAGE}>
      <PageHeader
        title="Edit instructor" onBack={() => navigate(`/instructors/${id}`)}
        note={instructor && [instructor.user?.name, instructor.employeeId].filter(Boolean).join(' · ')}
      />
      {instructor?._id === id ? <Form key={id} instructor={instructor} /> : <FormOutline sections={[6, 8, 3, 6]} />}
    </div>
  );
};

export default EditInstructor;
