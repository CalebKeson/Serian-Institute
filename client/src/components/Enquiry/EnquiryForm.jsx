// src/components/Enquiry/EnquiryForm.jsx
// The form on the website for asking about the college. It sends the enquiry itself.

import React, { useState } from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';
import { useEnquiryStore } from '../../stores/enquiryStore';
import { PHONE, PHONE_LINK } from '../../utils/college';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { groupCourses, nameGroup } from '../../utils/publicCourses';
import { useFormFields } from '../../utils/useFormFields';
import { TextField } from '../Common/PageKit';
import { TextArea } from '../Money/MoneyKit';

const TYPES = [
  ['course_inquiry', 'A course'], ['admission_inquiry', 'Joining the college'], ['fee_inquiry', 'Fees'],
  ['general_inquiry', 'Something else'], ['complaint', 'A complaint'], ['feedback', 'Feedback']
];
const CONTACT = [['phone', 'Phone call'], ['whatsapp', 'WhatsApp'], ['sms', 'SMS'], ['email', 'Email']];
const TIMES = [['anytime', 'Any time'], ['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']];
const MOST = 1000;

/** How they found the website, as SourceTracker noted it */
const getOrigin = () => {
  try {
    return {
      visitorId: localStorage.getItem('visitorId'),
      source: localStorage.getItem('visitorSource') || 'direct',
      utmSource: localStorage.getItem('utmSource') || '',
      utmMedium: localStorage.getItem('utmMedium') || '',
      utmCampaign: localStorage.getItem('utmCampaign') || ''
    };
  } catch {
    return { source: 'direct' };
  }
};

/** `course` is the one they pressed "Ask about this course" on. `courses` is null until it loads. */
const EnquiryForm = ({ courses, course = '' }) => {
  const { submitEnquiry, loading } = useEnquiryStore();
  const empty = {
    visitorName: '', visitorPhone: '', visitorEmail: '', enquiryType: 'course_inquiry', course,
    preferredContactMethod: 'phone', bestTimeToContact: 'anytime', message: ''
  };
  const { form, setForm, setErrors, field } = useFormFields(empty);
  const [problem, setProblem] = useState('');
  const [isSent, setIsSent] = useState(false);

  const names = [...new Set(groupCourses(courses || []).map(nameGroup))];
  if (form.course && !names.includes(form.course)) names.unshift(form.course);

  const send = async (submit) => {
    submit.preventDefault();
    const errors = {};
    const digits = form.visitorPhone.replace(/\D/g, '').length;
    if (!form.visitorName.trim()) errors.visitorName = 'Enter your name.';
    if (digits < 9 || digits > 15) errors.visitorPhone = 'Check the phone number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.visitorEmail.trim())) errors.visitorEmail = 'Check the email address.';
    if (!form.message.trim()) errors.message = 'Write what you would like to know.';
    setErrors(errors);
    setProblem('');
    if (Object.keys(errors).length) return document.getElementById(Object.keys(errors)[0])?.focus();

    const { course: chosen, ...answers } = form;
    const { success, message } = await submitEnquiry({ ...answers, courseOfInterestNames: chosen ? [chosen] : [], ...getOrigin() });
    if (success) setIsSent(true);
    else setProblem(message);
  };

  if (isSent) {
    return (
      <div role="status" className="py-8 text-center">
        <CheckCircle className="w-14 h-14 mx-auto text-emerald-600" />
        <h3 className="mt-4 text-xl font-semibold text-gray-900">Thank you, we have your message</h3>
        <p className="mt-2 text-base text-gray-600">
          Our team will reach you on {form.preferredContactMethod === 'email' ? form.visitorEmail : form.visitorPhone}. If it is urgent, call us
          on <a href={PHONE_LINK} className="font-medium text-blue-700 hover:underline">{PHONE}</a>.
        </p>
        <button type="button" onClick={() => { setForm(empty); setIsSent(false); }} className={`${SECONDARY} mt-6`}>Send another message</button>
      </div>
    );
  }

  return (
    <form onSubmit={send} noValidate className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
      <TextField {...field('visitorName')} label="Your name" autoComplete="name" />
      <TextField {...field('visitorPhone')} label="Phone number" type="tel" autoComplete="tel" placeholder="0712345678" />
      <TextField {...field('visitorEmail')} label="Email" type="email" autoComplete="email" className="md:col-span-2" />
      <TextField {...field('enquiryType')} label="What is it about?" options={TYPES} />
      <TextField {...field('course')} label="Course (optional)" options={[['', 'Not sure yet'], ...names.map(name => [name, name])]} />
      <TextField {...field('preferredContactMethod')} label="How should we reach you?" options={CONTACT} />
      <TextField {...field('bestTimeToContact')} label="Best time" options={TIMES} />
      <TextArea {...field('message')} label="Your message" rows={4} maxLength={MOST} />
      {problem && (
        <p role="alert" className="md:col-span-2 flex items-start gap-2 p-3 rounded-lg bg-red-50 text-sm text-red-800">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />{problem}
        </p>
      )}
      <div className="md:col-span-2">
        <button type="submit" disabled={loading} className={`${PRIMARY} w-full !h-12 !text-base`}>{loading ? 'Sending…' : 'Send message'}</button>
        <p className="mt-3 text-sm text-gray-600">We use these details only to answer you.</p>
      </div>
    </form>
  );
};

export default EnquiryForm;
