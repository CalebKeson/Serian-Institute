// src/utils/studentForm.js
// What the add and edit student forms ask for, and the checks they share.

export const EMPTY_STUDENT = {
  name: '',
  email: '',
  dateOfBirth: '',
  gender: '',
  phone: '',
  address: { street: '', city: '', state: '', zipCode: '' },
  emergencyContact: { name: '', relationship: '', phone: '' }
};

const EMAIL = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
export const isPhone = (text) => /^\d{10}$/.test(text.replace(/\D/g, ''));

export const isEmail = (text) => EMAIL.test(text);
export const PHONE_ERROR = 'Please enter a valid 10-digit phone number';

/**
 * @param {object} form
 * @param {boolean} isPast - Less may be known about a past student
 * @returns {object} What is wrong, by field name
 */
export const checkStudent = (form, isPast) => {
  const { address, emergencyContact: contact } = form;
  const errors = {};
  const need = (name, value, message) => { if (!value?.trim()) errors[name] = message; };

  need('name', form.name, 'Full name is required');
  need('gender', form.gender, 'Gender is required');
  if (!isPast) {
    need('email', form.email, 'Email is required');
    need('dateOfBirth', form.dateOfBirth, 'Date of birth is required');
    need('phone', form.phone, 'Phone number is required');
    need('address.street', address.street, 'Street address is required');
    need('address.city', address.city, 'City is required');
    need('address.state', address.state, 'County is required');
    need('address.zipCode', address.zipCode, 'Postal code is required');
    need('emergencyContact.name', contact.name, 'Emergency contact name is required');
    need('emergencyContact.relationship', contact.relationship, 'Relationship is required');
    need('emergencyContact.phone', contact.phone, 'Emergency contact phone is required');
  }

  if (form.email && !isEmail(form.email)) errors.email = 'Please enter a valid email address';
  if (form.phone && !isPhone(form.phone)) errors.phone = PHONE_ERROR;
  if (contact.phone && !isPhone(contact.phone)) errors['emergencyContact.phone'] = PHONE_ERROR;
  return errors;
};

/** For a new account, whose password is typed twice */
export const checkPassword = ({ password, confirmPassword }) => ({
  ...(!password ? { password: 'Password is required' } : password.length < 6 && { password: 'Use at least 6 characters' }),
  ...(!confirmPassword ? { confirmPassword: 'Type the password again' }
    : password !== confirmPassword && { confirmPassword: 'The passwords do not match' })
});
