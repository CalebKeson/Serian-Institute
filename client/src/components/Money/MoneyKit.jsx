// src/components/Money/MoneyKit.jsx
// The pieces the income, expenses, directors and reports pages share.

import React from 'react';
import { Printer } from 'lucide-react';
import { INPUT, LABEL, SECONDARY, SELECT, TD, TH } from '../../utils/feesStyles';

/** Table headings. `titles` are texts, or [text, 'right'] for a column of numbers. */
export const Head = ({ titles }) => (
  <thead className="border-y border-gray-100 bg-gray-50">
    <tr>
      {titles.map((title, i) => {
        const [text, side] = [title].flat();
        return (
          <th key={text} scope="col" className={`${TH} ${i ? '' : 'pl-5'} ${side ? '!text-right' : ''}`}>
            {text === 'Actions' ? <span className="sr-only">{text}</span> : text}
          </th>
        );
      })}
    </tr>
  </thead>
);

export const MoneyCell = ({ className = '', children }) => (
  <td className={`${TD} text-right whitespace-nowrap tabular-nums ${className}`}>{children}</td>
);

export const Filter = ({ label, value, onChange, options }) => (
  <select aria-label={label} value={value} onChange={event => onChange(event.target.value)} className={`${SELECT} w-full sm:w-auto`}>
    <option value="">{label}</option>
    {options.map(([option, text]) => <option key={option} value={option}>{text}</option>)}
  </select>
);

/** A labelled box for several lines. Spread `field(name)` from useFormFields on it. */
export const TextArea = ({ name, label, error, ...rest }) => (
  <div className="md:col-span-2">
    <label htmlFor={name} className={LABEL}>{label}</label>
    <textarea
      id={name} name={name} rows={3} aria-invalid={error ? true : undefined} {...rest}
      className={`${INPUT} !h-auto py-2 ${error ? '!border-red-500' : ''}`}
    />
    {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
  </div>
);

export const PrintButton = () => (
  <button type="button" onClick={() => window.print()} className={SECONDARY}><Printer className="w-4 h-4 mr-2" />Print</button>
);
