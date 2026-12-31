// src/utils/payments.js
// Who a payment can be recorded for, and the receipt that is printed for one.
import { formatCurrency, formatDate, getPaymentMethodInfo } from './feeFormatter';
import { getPaymentAdmissionNumber } from './admissionNumber';

/** Why no payment can be recorded for this student. The server refuses it too. */
export const NO_PAYMENT_NOTE = 'Graduated, nothing owed';

/**
 * Nothing more is recorded for a graduate who has paid in full
 * @param {string} studentStatus - The student's own status, such as active or graduated
 * @param {number} balance - What they still owe, for a course or in all
 */
export const canRecordPayment = (studentStatus, balance) => studentStatus !== 'graduated' || balance > 0;

export const PAYMENT_PURPOSES = {
  tuition: 'Tuition Fee',
  registration: 'Registration Fee',
  exam_fee: 'Examination Fee',
  lab_fee: 'Skills Lab Fee',
  materials: 'Learning Materials',
  other: 'Other'
};

const escape = (value) => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Opens the receipt ready to print. Returns false if the browser blocked the window. */
export const printReceipt = (payment) => {
  const receipt = window.open('', '_blank', 'width=800,height=900');
  if (!receipt) return false;

  const rows = [
    ['Date', formatDate(payment.paymentDate)],
    ['Student', payment.student?.user?.name],
    ['Admission No.', getPaymentAdmissionNumber(payment)],
    ['Course', payment.course?.name],
    ['Paid for', PAYMENT_PURPOSES[payment.paymentFor]],
    ['Payment method', getPaymentMethodInfo(payment.paymentMethod).label],
    ['Transaction code', payment.transactionId],
    ['Paid by', payment.payerName],
    ['Recorded by', payment.recordedBy?.name]
  ].filter(([, value]) => value);

  receipt.document.write(`<!doctype html><html><head><title>Receipt ${escape(payment.receiptNumber || '')}</title><style>
    body { font-family: Arial, sans-serif; color: #111827; padding: 40px; max-width: 640px; margin: 0 auto; }
    header { text-align: center; border-bottom: 2px solid #1d4ed8; padding-bottom: 16px; }
    h1 { font-size: 20px; margin: 0 0 4px; } p { margin: 0; color: #4b5563; }
    .row { display: flex; justify-content: space-between; gap: 24px; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
    .row span:first-child { color: #4b5563; } .row span:last-child { text-align: right; }
    .total { font-size: 18px; font-weight: bold; border-bottom: 0; } .total span:first-child { color: inherit; }
    footer { text-align: center; margin-top: 32px; font-size: 12px; }
  </style></head><body>
    <header><h1>Serian Business and Technology College</h1><p>Payment receipt ${escape(payment.receiptNumber || '')}</p></header>
    ${rows.map(([label, value]) => `<div class="row"><span>${label}</span><span>${escape(value)}</span></div>`).join('')}
    <div class="row total"><span>Amount paid</span><span>${formatCurrency(payment.amount)}</span></div>
    <footer><p>Thank you for your payment.</p></footer>
  </body></html>`);
  receipt.document.close();
  receipt.print();
  return true;
};
