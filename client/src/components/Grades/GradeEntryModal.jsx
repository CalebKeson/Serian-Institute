// src/components/Grades/GradeEntryModal.jsx
// Adds a grade, or changes one.

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/courseListAPI';
import { gradeAPI } from '../../services/gradeAPI';
import { getAdmissionNumber } from '../../utils/admissionNumber';
import { getDay, getToday } from '../../utils/days';
import { INPUT, LABEL, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { ASSESSMENT_TYPES, TERMS, getAcademicYears, getLetter, getLetterBadge, nameYear } from '../../utils/grades';
import { useFormFields } from '../../utils/useFormFields';
import { Badge, Dialog, TextField } from '../Common/PageKit';

// What is usual for each type, to save typing
const USUAL = {
  quiz: { maxScore: '10', weight: '1' }, assignment: { maxScore: '100', weight: '1' }, midterm: { maxScore: '100', weight: '2' },
  final: { maxScore: '100', weight: '3' }, project: { maxScore: '50', weight: '1.5' }
};

const start = (grade) => ({
  student: grade?.student?._id || '',
  assessmentType: grade?.assessmentType || '',
  assessmentName: grade?.assessmentName || '',
  score: String(grade?.score ?? ''),
  maxScore: String(grade?.maxScore ?? 100),
  weight: String(grade?.weight ?? 1),
  term: grade?.term || '',
  academicYear: grade?.academicYear || '',
  assessmentDate: getDay(grade?.assessmentDate) || getToday(),
  comments: grade?.comments || '',
  isPublished: grade?.isPublished || false,
  isExtraCredit: grade?.isExtraCredit || false
});

const NEEDED = {
  student: 'Choose the student.', assessmentType: 'Choose the type.', assessmentName: 'Enter a name for the assessment.', score: 'Enter the score.',
  maxScore: 'Enter the most they could get.', term: 'Choose the term.', academicYear: 'Choose the year.', assessmentDate: 'Enter the date.'
};

const check = (form) => {
  const errors = {};
  Object.entries(NEEDED).forEach(([name, message]) => { if (!form[name].trim()) errors[name] = message; });
  if (!errors.maxScore && !(Number(form.maxScore) >= 1)) errors.maxScore = 'This must be at least 1.';
  if (!errors.score && !(Number(form.score) >= 0)) errors.score = 'The score cannot be below 0.';
  if (!errors.score && !errors.maxScore && Number(form.score) > Number(form.maxScore)) errors.score = `The score cannot be more than ${form.maxScore}.`;
  if (!(Number(form.weight) >= 0 && Number(form.weight) <= 100)) errors.weight = 'The weight goes from 0 to 100.';
  if (form.assessmentDate > getToday()) errors.assessmentDate = 'The date cannot be in the future.';
  return errors;
};

const GradeEntryModal = ({ grade, courseId, students, onClose, onSaved }) => {
  const { form, setForm, setErrors, field } = useFormFields(start(grade));
  const [isSaving, setIsSaving] = useState(false);
  const share = form.score !== '' && Number(form.maxScore) > 0 ? (Number(form.score) / Number(form.maxScore)) * 100 : null;

  const type = field('assessmentType');
  const chooseType = (event) => {
    type.onChange(event);
    if (!grade) setForm(previous => ({ ...previous, ...USUAL[event.target.value] }));
  };
  const tick = (name, label, note) => (
    <label className="flex items-start gap-2.5 text-sm text-gray-700">
      <input
        type="checkbox" checked={form[name]} onChange={event => setForm(previous => ({ ...previous, [name]: event.target.checked }))}
        className="mt-0.5 h-4 w-4 accent-blue-600"
      />
      <span><span className="font-medium text-gray-900">{label}</span><span className="block text-gray-500">{note}</span></span>
    </label>
  );

  const save = async (event) => {
    event.preventDefault();
    const errors = check(form);
    if (Object.keys(errors).length) return setErrors(errors);
    const { student, ...rest } = form;
    const details = {
      ...rest, assessmentName: form.assessmentName.trim(), comments: form.comments.trim(),
      score: Number(form.score), maxScore: Number(form.maxScore), weight: Number(form.weight)
    };
    setIsSaving(true);
    try {
      await (grade ? gradeAPI.updateGrade(grade._id, details) : gradeAPI.createGrade({ ...details, student, course: courseId }));
      toast.success('Grade saved');
      onSaved();
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      title={grade ? 'Edit grade' : 'Add a grade'} note={grade?.student?.user?.name} onClose={onClose} width="max-w-2xl"
      footer={(
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button type="submit" form="grade-form" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Save'}</button>
        </>
      )}
    >
      <form id="grade-form" onSubmit={save} noValidate className="grid sm:grid-cols-2 gap-x-5 gap-y-4">
        {!grade && (
          <TextField
            {...field('student')} label="Student" className="sm:col-span-2"
            hint={students.length ? '' : 'Nobody is training on this course now.'}
            options={[['', 'Choose a student'], ...students.map(student => [student._id, `${student.user?.name} (${getAdmissionNumber(student, courseId)})`])]}
          />
        )}
        <TextField {...type} onChange={chooseType} label="Type of assessment" options={[['', 'Choose a type'], ...ASSESSMENT_TYPES]} />
        <TextField {...field('assessmentName')} label="Name of the assessment" maxLength={100} placeholder="Such as Chapter 1 quiz" />
        <TextField {...field('score')} label="Score" type="number" min="0" step="any" />
        <TextField {...field('maxScore')} label="Out of" type="number" min="1" step="any" />
        {share !== null && share >= 0 && share <= 100 && (
          <p className="sm:col-span-2 flex items-center gap-2 px-4 py-3 rounded-lg bg-gray-50 text-sm text-gray-700">
            That is <strong className="text-gray-900">{share.toFixed(1)}%</strong><Badge {...getLetterBadge(getLetter(share))} />
          </p>
        )}
        <TextField {...field('term')} label="Term" options={[['', 'Choose a term'], ...TERMS.map(term => [term, term])]} />
        <TextField {...field('academicYear')} label="Academic year" options={[['', 'Choose a year'], ...getAcademicYears(grade?.academicYear).map(year => [year, nameYear(year)])]} />
        <TextField {...field('assessmentDate')} label="Date of the assessment" type="date" max={getToday()} />
        <TextField {...field('weight')} label="Weight" type="number" min="0" max="100" step="any" hint="A higher weight counts for more" />
        <div className="sm:col-span-2">
          <label htmlFor="comments" className={LABEL}>Comments (optional)</label>
          <textarea name="comments" value={form.comments} onChange={field('comments').onChange} id="comments" rows={3} maxLength={500} className={`${INPUT} !h-auto py-2`} />
        </div>
        {tick('isPublished', 'Publish it', 'The student can see it. Otherwise it stays a draft.')}
        {tick('isExtraCredit', 'Extra credit', 'Work beyond what was asked.')}
      </form>
    </Dialog>
  );
};

export default GradeEntryModal;
