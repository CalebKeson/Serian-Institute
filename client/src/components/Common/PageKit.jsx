// src/components/Common/PageKit.jsx
// The pieces the students, courses and instructors pages are made of. The
// heading, search box, person and loading outlines come from FeesKit.

import React, { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router';
import { AlertCircle, X } from 'lucide-react';
import { CARD, DANGER, ICON_BUTTON, INPUT, LABEL, PAGE, SECONDARY, SELECT } from '../../utils/feesStyles';
import { PageHeader, RowsOutline } from '../Fees/FeesKit';

export const Badge = ({ label, color }) => (
  <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${color}`}>{label}</span>
);

/** Headline numbers. On a phone the first has a row of its own and the rest go in twos. */
export const Figures = ({ count, children }) => (
  <div
    className={`grid grid-cols-2 gap-3 sm:gap-5 ${
      count % 2 ? '[&>:first-child]:col-span-2 xl:[&>:first-child]:col-span-1' : ''} ${
      { 3: 'xl:grid-cols-3', 4: 'xl:grid-cols-4', 5: 'xl:grid-cols-5' }[count]}`}
  >
    {children}
  </div>
);

/** `isFlush` lets a table or list reach the edges */
export const Card = ({ title, note, action, isFlush, className = '', children }) => (
  <section className={`${CARD} ${isFlush ? 'overflow-hidden' : ''} ${className}`}>
    {title && (
      <div className="px-5 pt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold text-gray-900">{title}</h2>
          {note && <p className="mt-0.5 text-sm text-gray-500">{note}</p>}
        </div>
        {action}
      </div>
    )}
    <div className={isFlush ? 'pt-4' : 'p-5'}>{children}</div>
  </section>
);

/** Labelled details: `items` is [label, value] pairs */
export const Facts = ({ items, columns = 'sm:grid-cols-2' }) => (
  <dl className={`grid grid-cols-1 gap-x-6 gap-y-4 text-sm ${columns}`}>
    {items.map(([label, value]) => (
      <div key={label} className="min-w-0">
        <dt className="text-gray-500">{label}</dt>
        <dd className="mt-0.5 font-medium text-gray-900 break-words">{value || value === 0 ? value : 'Not given'}</dd>
      </div>
    ))}
  </dl>
);

/** `tabs` is [key, label] pairs */
export const Tabs = ({ tabs, active, onChange, label }) => (
  <nav aria-label={label} className="flex gap-2 overflow-x-auto p-0.5 -mx-0.5 [scrollbar-width:none]">
    {tabs.map(([key, text]) => (
      <button
        key={key} type="button" aria-pressed={active === key} onClick={() => onChange(key)}
        className={`h-9 px-3.5 rounded-full border text-sm font-medium whitespace-nowrap ${
          active === key ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-gray-200 text-gray-700 hover:border-blue-300'}`}
      >
        {text}
      </button>
    ))}
  </nav>
);

export const Empty = ({ icon, title, children }) => {
  const Icon = icon;
  return (
    <div className="px-5 py-12 text-center">
      <Icon className="mx-auto h-9 w-9 text-gray-400" />
      <p className="mt-3 font-medium text-gray-900">{title}</p>
      {children && <div className="mt-1 text-sm text-gray-500">{children}</div>}
    </div>
  );
};

export const NotFound = ({ title, to, linkText }) => (
  <div className={PAGE}>
    <section className={CARD}>
      <Empty icon={AlertCircle} title={title}>
        <p>It may have been removed, or the link may be wrong.</p>
        <Link to={to} className={`${SECONDARY} mt-5`}>{linkText}</Link>
      </Empty>
    </section>
  </div>
);

/** For lists the server sends a page at a time */
export const ServerPager = ({ pagination, onPage, noun }) => (pagination.total > 1 ? (
  <div className="px-5 py-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600">
    <span>Page {pagination.current} of {pagination.total} · {pagination.results} {noun}</span>
    <div className="flex gap-2">
      <button type="button" onClick={() => onPage(pagination.current - 1)} disabled={pagination.current <= 1} className={SECONDARY}>Previous</button>
      <button type="button" onClick={() => onPage(pagination.current + 1)} disabled={pagination.current >= pagination.total} className={SECONDARY}>Next</button>
    </div>
  </div>
) : null);

/** A window over the page. Escape and the cross close it. */
export const Dialog = ({ title, note, onClose, footer, width = 'max-w-md', children }) => {
  const titleId = useId();
  const box = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement;
    // A field that asked for the focus keeps it
    if (!box.current.contains(opener)) box.current.focus();
    const onKey = (event) => event.key === 'Escape' && close.current();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      opener?.focus?.();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-gray-900/50 overflow-y-auto p-4">
      <div className="min-h-full flex items-center justify-center">
        <div
          ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId}
          className={`w-full ${width} bg-white rounded-2xl shadow-xl outline-none`}
        >
          <div className="flex items-start justify-between gap-4 px-5 pt-5">
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg font-semibold text-gray-900">{title}</h2>
              {note && <div className="mt-0.5 text-sm text-gray-600">{note}</div>}
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className={`${ICON_BUTTON} -mt-1 -mr-1 flex-shrink-0`}>
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-5">{children}</div>
          <div className="flex flex-wrap justify-end gap-2 px-5 py-4 border-t border-gray-200">{footer}</div>
        </div>
      </div>
    </div>
  );
};

export const ConfirmDelete = ({ title, onCancel, onConfirm, isBusy, children }) => (
  <Dialog
    title={title}
    onClose={onCancel}
    footer={(
      <>
        <button type="button" onClick={onCancel} className={SECONDARY}>Cancel</button>
        <button type="button" onClick={onConfirm} disabled={isBusy} className={DANGER}>{isBusy ? 'Deleting…' : 'Delete'}</button>
      </>
    )}
  >
    <div className="space-y-2 text-sm text-gray-700">{children}</div>
  </Dialog>
);

/** A titled part of a form */
export const FormSection = ({ title, note, children }) => (
  <fieldset className={`${CARD} p-5`}>
    <legend className="sr-only">{title}</legend>
    <p aria-hidden="true" className="font-semibold text-gray-900">{title}</p>
    {note && <p className="mt-0.5 text-sm text-gray-500">{note}</p>}
    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">{children}</div>
  </fieldset>
);

/** A labelled box. Give it `options` ([value, label] pairs) for a dropdown; `end` sits inside the box. */
export const TextField = ({ name, label, error, hint, options, end, className = '', ...rest }) => {
  const shared = {
    id: name, name,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error || hint ? `${name}-note` : undefined,
    ...rest
  };
  const invalid = error ? '!border-red-500' : '';
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={name} className={LABEL}>{label}</label>
      <div className="relative">
        {options ? (
          <select {...shared} className={`${SELECT} w-full ${invalid}`}>
            {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        ) : <input type="text" {...shared} className={`${INPUT} ${end ? 'pr-11' : ''} ${invalid}`} />}
        {end && <div className="absolute inset-y-0 right-0 flex items-center">{end}</div>}
      </div>
      {(error || hint) && (
        <p id={`${name}-note`} className={`mt-1 text-sm ${error ? 'text-red-600' : 'text-gray-500'}`}>{error || hint}</p>
      )}
    </div>
  );
};

/** The buttons at the end of a form */
export const FormActions = ({ children }) => <div className="flex flex-wrap justify-end gap-2">{children}</div>;

const Grey = ({ className }) => <div className={`bg-gray-200 rounded ${className}`} />;

/** The shape of a form while it loads: `sections` is how many boxes each part has */
export const FormOutline = ({ sections }) => (
  <div role="status">
    <span className="sr-only">Loading</span>
    <div aria-hidden="true" className="animate-pulse space-y-5">
      {sections.map((fields, part) => (
        <div key={part} className={`${CARD} p-5`}>
          <Grey className="h-4 w-36" />
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
            {Array.from({ length: fields }, (_, field) => (
              <div key={field}>
                <Grey className="h-3 w-24 mb-2" />
                <Grey className="h-10 w-full !rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);

/** The shape of one person's or course's page while it loads */
export const ProfileOutline = ({ title, onBack }) => (
  <div className={PAGE}>
    <PageHeader title={title} onBack={onBack} />
    <div role="status">
      <span className="sr-only">Loading</span>
      <div aria-hidden="true" className="animate-pulse space-y-5">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-5">
          {[0, 1, 2, 3].map(card => (
            <div key={card} className={`${CARD} p-5`}>
              <Grey className="h-3 w-20 max-w-full" />
              <Grey className="mt-5 h-6 w-28 max-w-full" />
              <Grey className="mt-3 h-3 w-16" />
            </div>
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-5">
          <div className={`${CARD} p-5 lg:col-span-2 grid sm:grid-cols-2 gap-6`}>
            {[0, 1, 2, 3, 4, 5].map(fact => (
              <div key={fact}>
                <Grey className="h-3 w-20" />
                <Grey className="mt-2 h-4 w-40 max-w-full" />
              </div>
            ))}
          </div>
          <div className={`${CARD} pt-2`}><RowsOutline rows={3} /></div>
        </div>
      </div>
    </div>
  </div>
);
