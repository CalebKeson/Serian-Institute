// src/components/Students/StudentFields.jsx
// The questions the add and edit student forms share.

import React from 'react';
import { FormSection, TextField } from '../Common/PageKit';

const GENDERS = [['', 'Choose…'], ['male', 'Male'], ['female', 'Female'], ['other', 'Other']];

/** `children` go at the end of the first section */
const StudentFields = ({ field, isPast, children }) => {
  const label = (text) => `${text}${isPast ? ' (optional)' : ' *'}`;
  return (
    <>
      <FormSection title="Personal details">
        <TextField {...field('name')} label="Full name *" autoComplete="off" />
        <TextField {...field('email')} type="email" label={label('Email address')} placeholder="student@example.com" autoComplete="off" />
        <TextField {...field('phone')} type="tel" label={label('Phone number')} placeholder="0712345678" autoComplete="off" />
        <TextField {...field('gender')} label="Gender *" options={GENDERS} />
        <TextField {...field('dateOfBirth')} type="date" label={label('Date of birth')} />
        {children}
      </FormSection>
      <FormSection title="Address">
        <TextField {...field('address.street')} label={label('Street address')} autoComplete="off" />
        <TextField {...field('address.city')} label={label('Town or city')} autoComplete="off" />
        <TextField {...field('address.state')} label={label('County')} autoComplete="off" />
        <TextField {...field('address.zipCode')} label={label('Postal code')} autoComplete="off" />
      </FormSection>
      <FormSection title="Emergency contact">
        <TextField {...field('emergencyContact.name')} label={label('Name')} autoComplete="off" />
        <TextField {...field('emergencyContact.relationship')} label={label('Relationship')} placeholder="Such as mother or guardian" autoComplete="off" />
        <TextField {...field('emergencyContact.phone')} type="tel" label={label('Phone number')} placeholder="0723456789" autoComplete="off" />
      </FormSection>
    </>
  );
};

export default StudentFields;
