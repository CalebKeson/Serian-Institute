// src/utils/notifications.js
// The kinds of notifications.

import { AlertTriangle, Award, BookOpen, CalendarDays, ClipboardCheck, ClipboardList, GraduationCap, Info, Wallet } from 'lucide-react';

const KIND = {
  payment: ['Payments', Wallet, 'bg-emerald-50 text-emerald-700'],
  student: ['Students', GraduationCap, 'bg-blue-50 text-blue-700'],
  course: ['Courses', BookOpen, 'bg-violet-50 text-violet-700'],
  request: ['Requests and enquiries', ClipboardList, 'bg-orange-50 text-orange-700'],
  attendance: ['Attendance', ClipboardCheck, 'bg-emerald-50 text-emerald-700'],
  grade: ['Grades', Award, 'bg-violet-50 text-violet-700'],
  event: ['Events', CalendarDays, 'bg-blue-50 text-blue-700'],
  alert: ['Alerts', AlertTriangle, 'bg-red-50 text-red-700'],
  system: ['System', Info, 'bg-gray-100 text-gray-700']
};
export const KINDS = Object.entries(KIND).map(([key, [label]]) => [key, label]);

export const getKind = (type) => {
  const [label, icon, color] = KIND[type] || KIND.system;
  return { label, icon, color };
};
