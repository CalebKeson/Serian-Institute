// src/components/Money/DirectorMoney.jsx
// What directors put in and what the college paid them, as a table.

import React from 'react';
import { Link } from 'react-router';
import { Eye, Trash2 } from 'lucide-react';
import { nameDay } from '../../utils/days';
import { formatCurrency } from '../../utils/feeFormatter';
import { ICON_BUTTON, TABLE, TD } from '../../utils/feesStyles';
import { getIncomeStatus, getKind, getLabel, getMethod, TERMS } from '../../utils/money';
import { Badge } from '../Common/PageKit';
import { Head, MoneyCell } from './MoneyKit';

const getNote = (row) => [
  row.kind === 'loan' && row.interestRate ? `${row.interestRate}% interest a year` : '',
  row.isIn && row.kind !== 'donation' ? getLabel(TERMS, row.repaymentTerms) : '',
  row.description
].filter(Boolean).join(' · ');

/** Names each director unless `isOne`. Give `onRemove` to let repayments be removed. */
const DirectorMoney = ({ rows, isOne, onRemove }) => (
  <div className="relative overflow-x-auto">
    <table className={TABLE}>
      <Head titles={['Date', ...(isOne ? [] : ['Director']), 'What it was', 'Paid by', ['Money in', 'right'], ['Money out', 'right'], 'Actions']} />
      <tbody className="divide-y divide-gray-100 text-gray-700">
        {rows.map(row => (
          <tr key={row._id} className="hover:bg-gray-50">
            <td className={`${TD} pl-5 whitespace-nowrap`}>{nameDay(row.date)}</td>
            {!isOne && (
              <td className={`${TD} min-w-40`}>
                <Link to={`/directors/${row.directorId}`} className="font-medium text-gray-900 hover:text-blue-700 hover:underline">{row.directorName}</Link>
              </td>
            )}
            <td className={TD}>
              <span className="flex flex-wrap gap-1.5">
                <Badge {...getKind(row.kind)} />
                {row.isIn && row.status !== 'received' && <Badge {...getIncomeStatus(row.status)} />}
              </span>
              {getNote(row) && <span className="block mt-1 text-xs text-gray-500">{getNote(row)}</span>}
            </td>
            <td className={TD}>
              {getMethod(row.method)}
              {row.reference && <span className="block text-xs text-gray-500">{row.reference}</span>}
            </td>
            <MoneyCell className="font-semibold text-gray-900">{row.isIn && formatCurrency(row.amount)}</MoneyCell>
            <MoneyCell className="font-semibold text-gray-900">{!row.isIn && formatCurrency(row.amount)}</MoneyCell>
            <td className={`${TD} text-right`}>
              {row.isIn ? (
                <Link to={`/income/${row.incomeId}`} aria-label={`Open the ${getKind(row.kind).label.toLowerCase()} of ${nameDay(row.date)}`} title="Open" className={ICON_BUTTON}>
                  <Eye className="w-4 h-4" />
                </Link>
              ) : onRemove && (
                <button type="button" onClick={() => onRemove(row)} aria-label={`Remove the payment of ${nameDay(row.date)}`} title="Remove" className={ICON_BUTTON}>
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default DirectorMoney;
