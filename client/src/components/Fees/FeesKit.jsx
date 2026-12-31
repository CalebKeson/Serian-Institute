// src/components/Fees/FeesKit.jsx
// The pieces the fees pages are made of.

import React from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, CreditCard, RefreshCw, Search } from 'lucide-react';
import { formatCurrency, getFeeStatusBadge, getOwedLabel } from '../../utils/feeFormatter';
import { NO_PAYMENT_NOTE } from '../../utils/payments';
import { CARD, ICON_BUTTON, INPUT, PRIMARY, SECONDARY, TH } from '../../utils/feesStyles';
import { Initials } from '../Dashboard/DashboardLists';

export const PageHeader = ({ title, note, onBack, children }) => (
  <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
    <div className="flex items-start gap-2 min-w-0">
      {onBack && (
        <button type="button" onClick={onBack} aria-label="Go back" title="Go back" className={`${ICON_BUTTON} -ml-2 flex-shrink-0`}>
          <ArrowLeft className="w-5 h-5" />
        </button>
      )}
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{title}</h1>
        {note && <p className="mt-1 text-gray-600">{note}</p>}
      </div>
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </div>
);

export const RefreshButton = ({ onClick, isLoading }) => (
  <button type="button" onClick={onClick} disabled={isLoading} aria-label="Refresh" title="Refresh" className={`${SECONDARY} w-10 !px-0`}>
    <RefreshCw className="w-4 h-4" />
  </button>
);

/** Switched off, with the reason, for a graduate who owes nothing */
export const PayButton = ({ onClick, isBlocked, isSmall, name }) => (isSmall ? (
  // The reason is on a wrapper because a disabled button shows none
  <span title={isBlocked ? NO_PAYMENT_NOTE : 'Record payment'}>
    <button
      type="button" onClick={onClick} disabled={isBlocked}
      aria-label={`Record payment${name ? ` for ${name}` : ''}${isBlocked ? ` (${NO_PAYMENT_NOTE})` : ''}`} className={ICON_BUTTON}
    >
      <CreditCard className="w-4 h-4" />
    </button>
  </span>
) : (
  <span title={isBlocked ? NO_PAYMENT_NOTE : undefined}>
    <button type="button" onClick={onClick} disabled={isBlocked} className={PRIMARY}>
      <CreditCard className="w-4 h-4 mr-2" />
      Record payment
    </button>
  </span>
));

export const SearchBox = ({ value, onChange, placeholder, className = '', ...rest }) => (
  <div className={`relative ${className}`}>
    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
    <input
      type="search" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
      className={`${INPUT} pl-9`} {...rest}
    />
  </div>
);

export const Person = ({ name, note, badge }) => (
  <div className="flex items-center gap-3 min-w-0">
    <Initials name={name} className="bg-blue-50 text-blue-700" />
    <div className="min-w-0">
      <p className="font-medium text-gray-900 truncate">{name || 'N/A'}{badge}</p>
      <p className="text-xs text-gray-500 truncate">{note}</p>
    </div>
  </div>
);

export const StatusBadge = ({ status }) => {
  const { color, label } = getFeeStatusBadge(status);
  return <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${color}`}>{label}</span>;
};

export const Progress = ({ value, label, className = '' }) => {
  const percentage = Math.max(0, Math.min(100, Math.round(value || 0)));
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div
        role="progressbar" aria-label={label} aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100}
        className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden"
      >
        <div className={`h-full rounded-full ${percentage === 100 ? 'bg-emerald-600' : 'bg-blue-600'}`} style={{ width: `${percentage}%` }} />
      </div>
      <span className="w-9 text-right text-xs font-medium text-gray-600">{percentage}%</span>
    </div>
  );
};

/** What is left to pay, and what was unpaid when they were terminated or discontinued */
export const Balance = ({ balance, unpaidOnLeaving, status }) => (
  <>
    <span className={`font-semibold whitespace-nowrap ${balance > 0 ? 'text-orange-700' : 'text-gray-900'}`}>{formatCurrency(balance)}</span>
    {unpaidOnLeaving > 0 && (
      <span className="block text-xs font-normal text-gray-500">{formatCurrency(unpaidOnLeaving)} {getOwedLabel(status)}</span>
    )}
  </>
);

/** One course a student is on: its fee, what is paid and what is left */
export const CourseFeeItem = ({ course, children }) => (
  <li className="py-4 first:pt-0 last:pb-0">
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <p className="font-medium text-gray-900">{course.courseName}</p>
        <p className="text-xs text-gray-500 mt-0.5">{course.admissionNumber || course.courseCode}</p>
      </div>
      <StatusBadge status={course.status} />
    </div>
    <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
      <div>
        <dt className="text-gray-500">Fee</dt>
        <dd className="font-semibold text-gray-900">{formatCurrency(course.price)}</dd>
        {course.normalPrice !== undefined && (
          <dd className="text-xs text-gray-500">
            Normally {formatCurrency(course.normalPrice)}{course.feeReason && ` · ${course.feeReason}`}
          </dd>
        )}
      </div>
      <div>
        <dt className="text-gray-500">Paid</dt>
        <dd className="font-semibold text-gray-900">{formatCurrency(course.paid)}</dd>
      </div>
      <div>
        <dt className="text-gray-500">Balance</dt>
        <dd><Balance {...course} /></dd>
      </div>
    </dl>
    <Progress value={course.percentage} label={`Paid for ${course.courseName}`} className="mt-3" />
    {children && <div className="mt-3 flex flex-wrap gap-2">{children}</div>}
  </li>
);

/** A column heading that sorts the table. `sort` is { key, isDown }. */
export const SortHeading = ({ label, field, sort, onSort, isRight, className = '' }) => {
  const isActive = sort.key === field;
  const Arrow = sort.isDown ? ChevronDown : ChevronUp;
  return (
    <th
      scope="col" aria-sort={isActive ? (sort.isDown ? 'descending' : 'ascending') : undefined}
      className={`${TH} ${isRight ? 'text-right' : ''} ${className}`}
    >
      <button
        type="button" onClick={() => onSort({ key: field, isDown: isActive ? !sort.isDown : true })}
        className="inline-flex items-center gap-1 uppercase tracking-wider hover:text-gray-900"
      >
        {label}
        <Arrow className={`w-3 h-3 ${isActive ? '' : 'invisible'}`} />
      </button>
    </th>
  );
};

/** Goes with usePages. Nothing is shown when everything fits on one page. */
export const Pager = ({ first, shown, total, page, pageCount, onPage }) => (pageCount > 1 ? (
  <div className="px-5 py-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600">
    <span>{first + 1} to {first + shown} of {total}</span>
    <div className="flex gap-2">
      <button type="button" onClick={() => onPage(page - 1)} disabled={page === 1} className={SECONDARY}>Previous</button>
      <button type="button" onClick={() => onPage(page + 1)} disabled={page === pageCount} className={SECONDARY}>Next</button>
    </div>
  </div>
) : null);

const Grey = ({ className = '' }) => <div className={`bg-gray-200 rounded ${className}`} />;

export const RowsOutline = ({ rows = 6 }) => (
  <div aria-hidden="true" className="animate-pulse divide-y divide-gray-100">
    {Array.from({ length: rows }, (_, row) => (
      <div key={row} className="px-5 py-4 flex items-center gap-4">
        <Grey className="h-9 w-9 rounded-full flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <Grey className="h-3 w-40 max-w-full" />
          <Grey className="h-3 w-28 max-w-full" />
        </div>
        <Grey className="h-3 w-40 hidden lg:block" />
        <Grey className="h-3 w-24 hidden sm:block" />
        <Grey className="h-3 w-20" />
      </div>
    ))}
  </div>
);

/** The shape of a page while it loads: headline numbers, then boxes */
export const PageOutline = ({ label, figures = 4 }) => (
  <div role="status" className="space-y-5">
    <span className="sr-only">Loading {label}</span>
    <div aria-hidden="true" className="animate-pulse space-y-5">
      <div className={`grid sm:grid-cols-2 gap-5 ${figures === 3 ? 'xl:grid-cols-3' : 'xl:grid-cols-4'}`}>
        {Array.from({ length: figures }, (_, card) => (
          <div key={card} className={`${CARD} p-5`}>
            <Grey className="h-3 w-24" />
            <Grey className="mt-5 h-6 w-32" />
            <Grey className="mt-3 h-3 w-28" />
          </div>
        ))}
      </div>
      <div className={`${CARD} py-5`}>
        <Grey className="mx-5 mb-2 h-4 w-40" />
        <RowsOutline />
      </div>
    </div>
  </div>
);

export const LoadFailed = ({ children, onRetry }) => (
  <div className={`${CARD} py-14 px-5 text-center text-gray-700`}>
    <p>{children}</p>
    <button type="button" onClick={onRetry} className={`${SECONDARY} mt-4`}>Try again</button>
  </div>
);
