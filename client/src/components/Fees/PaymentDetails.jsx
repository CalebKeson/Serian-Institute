// src/components/Fees/PaymentDetails.jsx
// Everything recorded about one payment, with its receipt to print.

import React, { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatCurrency, formatDate, getPaymentMethodInfo } from '../../utils/feeFormatter';
import { getPaymentAdmissionNumber } from '../../utils/admissionNumber';
import { PAYMENT_PURPOSES, printReceipt } from '../../utils/payments';
import { ICON_BUTTON, PRIMARY, SECONDARY } from '../../utils/feesStyles';

const RELATIONSHIPS = {
  self: 'The student', parent: 'Parent', guardian: 'Guardian', sponsor: 'Sponsor', employer: 'Employer', other: 'Other'
};

const PaymentDetails = ({ payment, onClose }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const lines = [
    ['Student', payment.student?.user?.name],
    ['Admission No.', getPaymentAdmissionNumber(payment)],
    ['Course', payment.course?.name],
    ['Receipt', payment.receiptNumber],
    ['Method', getPaymentMethodInfo(payment.paymentMethod).label],
    ['Transaction code', payment.transactionId],
    ['Reference', payment.paymentReference],
    ['Paid for', PAYMENT_PURPOSES[payment.paymentFor]],
    ['Paid by', payment.payerName],
    ['Relationship', RELATIONSHIPS[payment.payerRelationship]],
    ['Payer contact', payment.payerContact],
    ['Recorded by', payment.recordedBy?.name],
    ['Status', payment.status !== 'completed' && payment.status],
    ['Notes', [payment.notes, payment.payerNotes].filter(Boolean).join(' · ')]
  ].filter(([, value]) => value);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
      onMouseDown={e => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-label="Payment details" className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 p-5 bg-gradient-to-br from-blue-600 to-indigo-700 text-white">
          <div>
            <p className="text-sm text-blue-50">{formatDate(payment.paymentDate)}</p>
            <p className="mt-1 text-3xl font-bold">{formatCurrency(payment.amount)}</p>
            {payment.splitGroup && <p className="mt-1 text-sm text-blue-50">One share of a split payment</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className={`${ICON_BUTTON} !text-white hover:!bg-[#fff]/20`}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <dl className="px-5 py-2 divide-y divide-gray-100 overflow-y-auto text-sm">
          {lines.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-2.5">
              <dt className="text-gray-500 whitespace-nowrap">{label}</dt>
              <dd className="font-medium text-gray-900 text-right break-words min-w-0">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex justify-end gap-2 px-5 py-4 border-t border-gray-200">
          <button type="button" onClick={onClose} className={SECONDARY}>Close</button>
          <button
            type="button" className={PRIMARY}
            onClick={() => printReceipt(payment) || toast.error('Allow pop-ups for this site to print')}
          >
            <Printer className="w-4 h-4 mr-2" />
            Print receipt
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentDetails;
