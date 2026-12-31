// src/components/Instructors/InstructorFields.jsx
// The questions the add and edit instructor forms share.

import React, { useCallback, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { instructorAPI } from '../../services/instructorAPI';
import { ICON_BUTTON, SECONDARY } from '../../utils/feesStyles';
import { getInstructorStatus } from '../../utils/statusBadges';
import { useSection } from '../../utils/useSection';
import { FormSection, TextField } from '../Common/PageKit';

const STATUSES = ['active', 'inactive', 'on_leave', 'terminated', 'retired'].map(status => [status, getInstructorStatus(status).label]);
const GENDERS = [['', 'Choose…'], ['male', 'Male'], ['female', 'Female'], ['other', 'Other']];
const EMPLOYMENT = [['full-time', 'Full time'], ['part-time', 'Part time'], ['contract', 'Contract'], ['visiting', 'Visiting']];
const SCHEDULES = [['monthly', 'Every month'], ['bi-weekly', 'Every two weeks']];
const NO_QUALIFICATION = { degree: '', institution: '', year: '' };

const Qualifications = ({ items, onChange }) => {
  const [adding, setAdding] = useState(NO_QUALIFICATION);
  const box = (name) => ({
    name: `qualification-${name}`, value: adding[name],
    onChange: event => setAdding(previous => ({ ...previous, [name]: event.target.value }))
  });
  const isReady = adding.degree.trim() && adding.institution.trim() && Number(adding.year) > 0;
  const add = () => {
    onChange([...items, { ...adding, year: Number(adding.year) }]);
    setAdding(NO_QUALIFICATION);
  };
  return (
    <FormSection title="Qualifications" note="Fill in all three, then press Add.">
      {items.length > 0 && (
        <ul className="md:col-span-2 space-y-2">
          {items.map((item, i) => (
            <li key={item._id || i} className="flex items-center justify-between gap-3 px-4 py-2 rounded-lg bg-gray-50 text-sm">
              <span className="min-w-0">
                <span className="block font-medium text-gray-900">{item.degree}</span>
                <span className="block text-gray-600">{[item.institution, item.year].filter(Boolean).join(', ')}</span>
              </span>
              <button type="button" onClick={() => onChange(items.filter((_, other) => other !== i))} aria-label={`Remove ${item.degree}`} title="Remove" className={ICON_BUTTON}>
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <TextField {...box('degree')} label="Qualification" placeholder="Such as Diploma in ICT" />
      <TextField {...box('institution')} label="Institution" />
      <TextField {...box('year')} label="Year" type="number" inputMode="numeric" placeholder="2020" />
      <div className="flex items-end">
        <button type="button" onClick={add} disabled={!isReady} className={SECONDARY}><Plus className="w-4 h-4 mr-2" />Add</button>
      </div>
    </FormSection>
  );
};

const loadOthers = async () => (await instructorAPI.getInstructors({ limit: 200 })).data.data;

/** `id` is the instructor being edited, if any. `children` go after their personal details. */
const InstructorFields = ({ field, form, setForm, id, children }) => {
  const { data } = useSection(useCallback(loadOthers, []));
  const others = (data || []).filter(other => other._id !== id && other.user);
  return (
    <>
      <FormSection title="Personal details">
        <TextField {...field('name')} label="Full name *" autoComplete="off" />
        <TextField {...field('email')} type="email" label="Email address *" hint="They sign in with this" autoComplete="off" />
        <TextField {...field('phone')} type="tel" label="Phone number *" placeholder="0712345678" autoComplete="off" />
        <TextField {...field('personalEmail')} type="email" label="Personal email" autoComplete="off" />
        <TextField {...field('dateOfBirth')} type="date" label="Date of birth" />
        <TextField {...field('gender')} label="Gender" options={GENDERS} />
      </FormSection>
      {children}
      <FormSection title="Work">
        <TextField {...field('department')} label="Department *" placeholder="Such as Computer Studies" />
        <TextField {...field('designation')} label="Job title" placeholder="Such as Senior Instructor" />
        <TextField {...field('specialization')} label="Specialization *" placeholder="Such as Computer Applications" />
        <TextField {...field('supervisor')} label="Supervisor" options={[['', 'None'], ...others.map(other => [other.user._id, other.user.name])]} />
        <TextField {...field('hireDate')} type="date" label="Hire date *" />
        <TextField {...field('employmentType')} label="Employment type" options={EMPLOYMENT} />
        <TextField {...field('maxWorkload')} type="number" min="1" max="8" label="Most courses at once" />
        {id && <TextField {...field('status')} label="Status" options={STATUSES} />}
      </FormSection>
      <Qualifications items={form.qualifications} onChange={qualifications => setForm(previous => ({ ...previous, qualifications }))} />
      <FormSection title="Salary and bank account">
        <TextField {...field('salary')} type="number" inputMode="numeric" min="0" label="Monthly salary (KSh)" />
        <TextField {...field('paymentSchedule')} label="Paid" options={SCHEDULES} />
        <TextField {...field('bankAccount.bankName')} label="Bank name" autoComplete="off" />
        <TextField {...field('bankAccount.accountNumber')} label="Account number" autoComplete="off" />
        <TextField {...field('bankAccount.accountName')} label="Account name" autoComplete="off" />
        <TextField {...field('bankAccount.branch')} label="Branch" autoComplete="off" />
      </FormSection>
    </>
  );
};

export default InstructorFields;
