// src/components/Money/BudgetTable.jsx
// Each category with its budget and spending. Those under another are set in, and
// counted in the one above.

import React from 'react';
import { Edit, Trash2 } from 'lucide-react';
import { ICON_BUTTON, TABLE, TD } from '../../utils/feesStyles';
import { formatMoney, getStanding } from '../../utils/money';
import { Badge } from '../Common/PageKit';
import { Head, MoneyCell } from './MoneyKit';

const Used = ({ budget, spent, standing }) => {
  if (!budget) return null;
  const percentage = Math.round((spent / budget) * 100);
  return (
    <div className="flex items-center gap-2 min-w-32">
      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden" aria-hidden="true">
        <div className={`h-full rounded-full ${standing === 'over' ? 'bg-red-600' : 'bg-blue-600'}`} style={{ width: `${Math.min(100, percentage)}%` }} />
      </div>
      <span className="w-10 text-right text-xs font-medium text-gray-600">{percentage}%</span>
    </div>
  );
};

/** Give `onEdit` and `onDelete` to change the categories */
const BudgetTable = ({ rows, totals, onEdit, onDelete }) => (
  <div className="relative overflow-x-auto">
    <table className={TABLE}>
      <Head titles={['Category', ['Budget', 'right'], ['Spent', 'right'], ['Left', 'right'], 'Used', 'Status', ...(onEdit ? ['Actions'] : [])]} />
      <tbody className="divide-y divide-gray-100 text-gray-700">
        {rows.map(row => (
          <tr key={row._id} className="hover:bg-gray-50">
            <td className={`${TD} pl-5 min-w-44`}>
              <div style={{ paddingLeft: `${row.depth * 1.25}rem` }}>
                <span className={row.depth ? 'text-gray-700' : 'font-medium text-gray-900'}>{row.name}</span>
                {!row.isActive && <span className="ml-2 text-xs text-gray-500">Switched off</span>}
                {row.description && <span className="block text-xs text-gray-500">{row.description}</span>}
              </div>
            </td>
            <MoneyCell>{row.budget ? formatMoney(row.budget) : '–'}</MoneyCell>
            <MoneyCell className="font-medium text-gray-900">{formatMoney(row.spent)}</MoneyCell>
            <MoneyCell className={row.standing === 'over' ? 'font-medium text-red-600' : ''}>{row.budget ? formatMoney(row.left) : '–'}</MoneyCell>
            <td className={TD}><Used {...row} /></td>
            <td className={TD}><Badge {...getStanding(row.standing)} /></td>
            {onEdit && (
              <td className={`${TD} text-right whitespace-nowrap`}>
                <button type="button" onClick={() => onEdit(row)} aria-label={`Edit ${row.name}`} title="Edit" className={ICON_BUTTON}><Edit className="w-4 h-4" /></button>
                <span title={row.canDelete ? 'Delete' : 'It has expenses or other categories under it'}>
                  <button type="button" onClick={() => onDelete(row)} disabled={!row.canDelete} aria-label={`Delete ${row.name}`} className={ICON_BUTTON}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                </span>
              </td>
            )}
          </tr>
        ))}
      </tbody>
      <tfoot className="border-t border-gray-200 bg-gray-50 font-semibold text-gray-900">
        <tr>
          <th scope="row" className={`${TD} pl-5 text-left`}>Total</th>
          <MoneyCell>{formatMoney(totals.budget)}</MoneyCell>
          <MoneyCell>{formatMoney(totals.spent)}</MoneyCell>
          <MoneyCell>{formatMoney(totals.left)}</MoneyCell>
          <td colSpan={onEdit ? 3 : 2} />
        </tr>
      </tfoot>
    </table>
  </div>
);

export default BudgetTable;
