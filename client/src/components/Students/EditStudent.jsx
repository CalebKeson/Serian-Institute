// src/components/Students/EditStudent.jsx

import React, { useCallback, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import toast from 'react-hot-toast';
import { studentAPI } from '../../services/studentAPI';
import { useAuthStore } from '../../stores/authStore';
import { useStudentStore } from '../../stores/studentStore';
import { getAdmissionNumber } from '../../utils/admissionNumber';
import { PAGE, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { getStudentStatus } from '../../utils/statusBadges';
import { formatStudentForAPI, formatStudentForForm } from '../../utils/studentDataFormatter';
import { checkStudent, EMPTY_STUDENT } from '../../utils/studentForm';
import { useFormFields } from '../../utils/useFormFields';
import { useSection } from '../../utils/useSection';
import { FormActions, FormOutline, NotFound, TextField } from '../Common/PageKit';
import { PageHeader } from '../Fees/FeesKit';
import StudentFields from './StudentFields';

const STATUSES = ['active', 'inactive', 'suspended', 'graduated'].map(status => [status, getStudentStatus(status).label]);

const toForm = (student) => formatStudentForForm({
  name: student.user?.name || '',
  email: student.user?.email || '',
  dateOfBirth: student.dateOfBirth || '',
  gender: student.gender || '',
  phone: student.phone || '',
  address: { ...EMPTY_STUDENT.address, ...student.address },
  emergencyContact: { ...EMPTY_STUDENT.emergencyContact, ...student.emergencyContact },
  status: student.status || 'active'
});

const Form = ({ student }) => {
  const navigate = useNavigate();
  const updateStudent = useStudentStore(s => s.updateStudent);
  const { form, field, setErrors } = useFormFields(() => toForm(student));
  const [isSaving, setIsSaving] = useState(false);
  const isPast = Boolean(student.isHistoricalRecord);
  const profile = `/students/${student._id}`;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = checkStudent(form, isPast);
    setErrors(errors);
    if (Object.keys(errors).length) {
      toast.error('Please fix the errors in the form');
      return;
    }
    setIsSaving(true);
    const result = await updateStudent(student._id, formatStudentForAPI(form, false));
    setIsSaving(false);
    // The store has shown whether it worked
    if (result.success) navigate(profile);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <StudentFields field={field} isPast={isPast}>
        <TextField {...field('status')} label="Status" options={STATUSES} />
      </StudentFields>
      <FormActions>
        <Link to={profile} className={SECONDARY}>Cancel</Link>
        <button type="submit" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Save changes'}</button>
      </FormActions>
    </form>
  );
};

const EditStudent = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const role = useAuthStore(s => s.user?.role);
  const { data: student, failed } = useSection(useCallback(async () => (await studentAPI.getStudent(id)).data.data, [id]));

  if (role !== 'admin') return <Navigate to="/students" replace />;
  if (failed) return <NotFound title="This student could not be opened" to="/students" linkText="Back to students" />;
  return (
    <div className={PAGE}>
      <PageHeader
        title="Edit student" onBack={() => navigate(`/students/${id}`)}
        note={student && [student.user?.name, student.admissionNumbers?.length && getAdmissionNumber(student)].filter(Boolean).join(' · ')}
      />
      {student ? <Form key={student._id} student={student} /> : <FormOutline sections={[6, 4, 3]} />}
    </div>
  );
};

export default EditStudent;
