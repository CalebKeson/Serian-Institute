// src/components/Fees/PaymentHistoryTable.jsx
// Payments, ten at a time. Opening one shows its details and receipt.

import React, { useCallback, useState } from 'react';
import { Eye } from 'lucide-react';
import { formatCurrency, formatDate, getPaymentMethodInfo } from '../../utils/feeFormatter';
import { getPaymentAdmissionNumber } from '../../utils/admissionNumber';
import { ICON_BUTTON, TABLE, TD, TH } from '../../utils/feesStyles';
import { usePages } from '../../utils/usePages';
import { Pager, Person } from './FeesKit';
import PaymentDetails from './PaymentDetails';

const PaymentHistoryTable = ({ payments, showStudent = true, showActions = true, emptyText = 'No payments yet' }) => {
  const [opened, setOpened] = useState(null);
  const { shown, pager } = usePages(payments);
  const close = useCallback(() => setOpened(null), []);

  if (!payments.length) return <p className="py-14 px-5 text-center text-sm text-gray-500">{emptyText}</p>;

  return (
    <>
      <div className="relative overflow-x-auto">
        <table className={TABLE}>
          <thead className="border-y border-gray-100 bg-gray-50">
            <tr>
              {showStudent && <th scope="col" className={`${TH} pl-5`}>Student</th>}
              <th scope="col" className={TH}>Course</th>
              <th scope="col" className={TH}>Date</th>
              <th scope="col" className={TH}>Receipt</th>
              <th scope="col" className={TH}>Method</th>
              <th scope="col" className={`${TH} text-right`}>Amount</th>
              {showActions && <th scope="col" className={TH}><span className="sr-only">Details</span></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {shown.map(payment => {
              const name = payment.student?.user?.name || payment.studentName;
              return (
                <tr key={payment._id} className="hover:bg-gray-50">
                  {showStudent && (
                    <td className={`${TD} pl-5 whitespace-nowrap`}>
                      <Person name={name} note={getPaymentAdmissionNumber(payment)} />
                    </td>
                  )}
                  <td className={`${TD} text-gray-700 min-w-44`}>{payment.course?.name || 'N/A'}</td>
                  <td className={`${TD} text-gray-700 whitespace-nowrap`}>{formatDate(payment.paymentDate)}</td>
                  <td className={`${TD} font-medium text-gray-900 whitespace-nowrap`}>{payment.receiptNumber || '–'}</td>
                  <td className={`${TD} whitespace-nowrap`}>
                    <span className="text-gray-900">{getPaymentMethodInfo(payment.paymentMethod).label}</span>
                    {payment.transactionId && <span className="block text-xs text-gray-500">{payment.transactionId}</span>}
                  </td>
                  <td className={`${TD} text-right whitespace-nowrap`}>
                    <span className="font-semibold text-gray-900">{formatCurrency(payment.amount)}</span>
                    {payment.status !== 'completed'
                      ? <span className="block text-xs font-medium text-orange-700 capitalize">{payment.status}</span>
                      : payment.splitGroup && (
                        <span className="block text-xs text-gray-500" title="Part of one payment shared between students or courses">Split payment</span>
                      )}
                  </td>
                  {showActions && (
                    <td className={`${TD} text-right`}>
                      <button
                        type="button" onClick={() => setOpened(payment)} className={ICON_BUTTON}
                        title="Details and receipt" aria-label={`Details of receipt ${payment.receiptNumber}, ${name || ''}`}
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pager {...pager} />
      {opened && <PaymentDetails payment={opened} onClose={close} />}
    </>
  );
};

export default PaymentHistoryTable;
