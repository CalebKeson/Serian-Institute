// src/components/Money/Statement.jsx
// Amounts under each other with their totals, as in a printed account.

import React from 'react';
import { formatMoney } from '../../utils/money';

const STYLES = {
  heading: 'pt-4 first:pt-0 font-semibold text-gray-900',
  total: 'border-t border-gray-200 pt-2 font-semibold text-gray-900',
  result: 'mt-3 px-3 -mx-3 py-2.5 rounded-lg bg-gray-100 font-bold text-gray-900'
};

/** `lines` is [label, amount, 'heading', 'total' or 'result'] rows. A heading has no amount. */
const Statement = ({ lines }) => (
  <div className="text-sm">
    {lines.map(([label, amount, style], i) => (
      <p key={i} className={`flex items-baseline justify-between gap-4 py-1.5 ${STYLES[style] || 'text-gray-700'}`}>
        <span className={style ? '' : 'pl-3'}>{label}</span>
        {amount !== null && <span className={`whitespace-nowrap tabular-nums ${amount < 0 ? 'text-red-600' : ''}`}>{formatMoney(amount)}</span>}
      </p>
    ))}
  </div>
);

export default Statement;
