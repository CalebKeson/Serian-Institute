// src/utils/users.js
// The wording of the users, profile and settings pages.

const ROLE = {
  admin: { label: 'Admin', note: 'Sees and changes everything', color: 'bg-red-100 text-red-800' },
  receptionist: { label: 'Receptionist', note: 'Visitors, students, courses and fees', color: 'bg-blue-100 text-blue-800' },
  instructor: { label: 'Instructor', note: 'Their own courses and students', color: 'bg-purple-100 text-purple-800' },
  student: { label: 'Student', note: 'Their own courses, grades and fees', color: 'bg-green-100 text-green-800' },
  parent: { label: 'Parent', note: 'Events and grades', color: 'bg-orange-100 text-orange-800' }
};
export const ROLES = Object.entries(ROLE).map(([key, { label }]) => [key, label]);
export const getRole = (role) => ROLE[role] || ROLE.student;
export const getRoleBadge = (role) => ({ label: getRole(role).label, color: getRole(role).color });

export const EMAIL = /^\S+@\S+\.\S+$/;

/** What is wrong with a new password typed twice, by field */
export const checkPassword = ({ password, confirmPassword }) => {
  if (password.length < 6) return { password: 'Use at least 6 characters.' };
  return password === confirmPassword ? {} : { confirmPassword: 'The passwords do not match.' };
};
