// src/utils/useFormFields.js
import { useState } from 'react';

const read = (form, name) => name.split('.').reduce((part, key) => part?.[key], form) ?? '';

const write = (form, name, value) => {
  const [first, second] = name.split('.');
  return { ...form, [first]: second ? { ...form[first], [second]: value } : value };
};

/**
 * The answers in a form and what is wrong with them. A field inside a group is
 * named with a dot, such as address.city. Spread `field(name)` on <TextField>.
 */
export const useFormFields = (initial) => {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});

  const handleChange = ({ target: { name, value } }) => {
    setForm(previous => write(previous, name, value));
    setErrors(previous => (previous[name] ? { ...previous, [name]: '' } : previous));
  };

  return {
    form,
    setForm,
    setErrors,
    field: (name) => ({ name, value: read(form, name), onChange: handleChange, error: errors[name] })
  };
};
