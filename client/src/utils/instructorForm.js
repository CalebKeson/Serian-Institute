// src/utils/instructorForm.js
// What the add and edit instructor forms hold, and the checks they share.

import { formatInstructorForForm } from './instructorDataFormatter';
import { isEmail, isPhone, PHONE_ERROR } from './studentForm';

/** The answers for a new instructor, or for one being edited. Those with no box are sent back unchanged. */
export const toInstructorForm = (instructor = {}) => formatInstructorForForm({
  name: instructor.user?.name || '',
  email: instructor.user?.email || '',
  department: instructor.department || '',
  designation: instructor.designation || '',
  specialization: instructor.specialization || '',
  qualifications: instructor.qualifications,
  certifications: instructor.certifications,
  expertise: instructor.expertise,
  hireDate: instructor.hireDate || '',
  instructorSince: instructor.instructorSince,
  employmentType: instructor.employmentType || 'full-time',
  contractStartDate: instructor.contractStartDate,
  contractEndDate: instructor.contractEndDate,
  contractDuration: instructor.contractDuration,
  supervisor: instructor.supervisor?._id || '',
  salary: instructor.salary ?? '',
  salaryCurrency: instructor.salaryCurrency || 'KES',
  paymentSchedule: instructor.paymentSchedule || 'monthly',
  bankAccount: instructor.bankAccount,
  benefits: instructor.benefits,
  phone: instructor.phone || '',
  personalEmail: instructor.personalEmail || '',
  dateOfBirth: instructor.dateOfBirth || '',
  gender: instructor.gender || '',
  address: instructor.address,
  emergencyContact: instructor.emergencyContact,
  status: instructor.status || 'active',
  teachingStatus: instructor.teachingStatus || 'available',
  maxWorkload: instructor.maxWorkload || 5,
  notes: instructor.notes
});

/** @returns {object} What is wrong, by field name */
export const checkInstructor = (form) => {
  const { bankName, accountNumber, accountName, branch } = form.bankAccount;
  const errors = {};
  const need = (name, value, message) => { if (!value?.trim()) errors[name] = message; };

  need('name', form.name, 'Full name is required');
  need('email', form.email, 'Email is required');
  need('department', form.department, 'Department is required');
  need('specialization', form.specialization, 'Specialization is required');
  need('phone', form.phone, 'Phone number is required');
  need('hireDate', form.hireDate, 'Hire date is required');
  if ([bankName, accountNumber, accountName, branch].some(text => text?.trim())) {
    need('bankAccount.bankName', bankName, 'Give the bank name too');
    need('bankAccount.accountNumber', accountNumber, 'Give the account number too');
  }

  if (form.email && !isEmail(form.email)) errors.email = 'Please enter a valid email address';
  if (form.phone && !isPhone(form.phone)) errors.phone = PHONE_ERROR;
  if (form.salary && form.salary < 0) errors.salary = 'Salary cannot be negative';
  if (form.maxWorkload < 1 || form.maxWorkload > 8) errors.maxWorkload = 'Choose from 1 to 8 courses';
  return errors;
};
