// src/components/Dashboard/DashboardLists.jsx
// The lists on the admin dashboard: what needs attention, and the latest records.

import React from 'react';
import { Link } from 'react-router';
import { BookOpen, CalendarDays, CheckCircle, ChevronRight, ClipboardList, MessageSquare, Phone, Receipt, Wallet } from 'lucide-react';
import { formatCurrency, formatDate, getPaymentMethodInfo } from '../../utils/feeFormatter';
import { Empty } from './Panel';

const getInitials = (name) => (name || '?').trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();

const some = (count, one, many) => `${count.toLocaleString()} ${count === 1 ? one : many}`;

// Each has a page where it can be dealt with
const getTasks = ({ enquiries, visits, finishedCourses, owed, expensesToApprove, withoutPhone }) => [
  enquiries.count && {
    icon: MessageSquare, color: 'bg-violet-50 text-violet-700', to: '/enquiries',
    text: `${some(enquiries.count, 'enquiry', 'enquiries')} waiting for a reply`,
    note: `Oldest from ${formatDate(enquiries.since)}`
  },
  visits.count && {
    icon: ClipboardList, color: 'bg-blue-50 text-blue-700', to: '/requests',
    text: `${some(visits.count, 'visitor request', 'visitor requests')} waiting`,
    note: `Oldest from ${formatDate(visits.since)}`
  },
  owed.students && {
    icon: Wallet, color: 'bg-orange-50 text-orange-700', to: '/fees',
    text: `${some(owed.students, 'student owes', 'students owe')} fees`,
    note: `${formatCurrency(owed.amount)} in all`
  },
  finishedCourses && {
    icon: BookOpen, color: 'bg-emerald-50 text-emerald-700', to: '/courses',
    text: `${some(finishedCourses, 'course has', 'courses have')} run full length`,
    note: 'Still marked active'
  },
  expensesToApprove && {
    icon: Receipt, color: 'bg-rose-50 text-rose-700', to: '/expenses',
    text: `${some(expensesToApprove, 'expense', 'expenses')} to approve`,
    note: 'Waiting for approval'
  },
  withoutPhone && {
    icon: Phone, color: 'bg-gray-100 text-gray-700', to: '/students',
    text: `${some(withoutPhone, 'student has', 'students have')} no phone number`,
    note: 'Add it on their record'
  }
].filter(Boolean);

export const AttentionList = ({ data }) => {
  const tasks = getTasks(data);
  if (!tasks.length) {
    return (
      <div className="py-10 text-center text-sm text-gray-600">
        <CheckCircle className="w-8 h-8 mx-auto mb-2 text-emerald-600" />
        Nothing needs your attention
      </div>
    );
  }
  return (
    <ul className="-mx-2 self-stretch mb-auto">
      {tasks.map((task) => {
        const Icon = task.icon;
        return (
          <li key={task.to}>
            <Link to={task.to} className="flex items-center gap-3 px-2 py-2.5 rounded-lg hover:bg-gray-50">
              <span className={`h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 ${task.color}`}>
                <Icon className="w-4 h-4" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-medium text-gray-900">{task.text}</span>
                <span className="block text-xs text-gray-500">{task.note}</span>
              </span>
              <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
};

export const Initials = ({ name, className }) => (
  <span className={`h-9 w-9 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0 ${className}`} aria-hidden="true">
    {getInitials(name)}
  </span>
);

export const RecentPayments = ({ data }) => {
  if (!data.recentPayments.length) return <Empty>No payments recorded yet</Empty>;
  return (
    <ul className="divide-y divide-gray-100 mb-auto">
      {data.recentPayments.map(payment => (
        <li key={payment.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
          <Initials name={payment.studentName} className="bg-blue-50 text-blue-700" />
          <div className="flex-1 min-w-0">
            {payment.studentId
              ? <Link to={`/students/${payment.studentId}`} className="block text-sm font-medium text-gray-900 hover:text-blue-700 truncate">{payment.studentName}</Link>
              : <p className="text-sm font-medium text-gray-900 truncate">{payment.studentName}</p>}
            <p className="text-xs text-gray-500 truncate">{payment.courseName} · Receipt {payment.receiptNumber}</p>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-sm font-semibold text-gray-900">{formatCurrency(payment.amount)}</p>
            <p className="text-xs text-gray-500">{getPaymentMethodInfo(payment.method).label} · {formatDate(payment.date)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
};

const ENQUIRY_TYPES = {
  course_inquiry: 'Course',
  admission_inquiry: 'Admission',
  fee_inquiry: 'Fees',
  general_inquiry: 'General',
  complaint: 'Complaint',
  feedback: 'Feedback',
  other: 'Other'
};

const ENQUIRY_STATUSES = {
  pending: ['Waiting', 'bg-yellow-100 text-yellow-800'],
  'in-progress': ['In progress', 'bg-blue-100 text-blue-800'],
  completed: ['Done', 'bg-green-100 text-green-800'],
  cancelled: ['Cancelled', 'bg-gray-100 text-gray-700']
};

export const RecentEnquiries = ({ data }) => {
  if (!data.recentEnquiries.length) return <Empty>No online enquiries yet</Empty>;
  return (
    <ul className="divide-y divide-gray-100 mb-auto">
      {data.recentEnquiries.map(enquiry => {
        const [status, color] = ENQUIRY_STATUSES[enquiry.status] || ENQUIRY_STATUSES.pending;
        return (
          <li key={enquiry.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <Initials name={enquiry.name} className="bg-violet-50 text-violet-700" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{enquiry.name}</p>
              <p className="text-xs text-gray-500 truncate" title={enquiry.message}>
                {ENQUIRY_TYPES[enquiry.type] || 'General'} · {enquiry.message}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${color}`}>{status}</span>
              <p className="text-xs text-gray-500 mt-0.5">{formatDate(enquiry.date)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
};

export const UpcomingEvents = ({ events }) => (
  <ul className="space-y-3 mb-auto">
    {events.map(event => (
      <li key={event._id}>
        <Link to={`/events/${event._id}`} className="flex items-center gap-3 text-sm hover:text-blue-700">
          <CalendarDays className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <span className="flex-1 min-w-0 truncate font-medium text-gray-900">{event.title}</span>
          <span className="text-xs text-gray-500">{formatDate(event.startDate)}</span>
        </Link>
      </li>
    ))}
  </ul>
);
