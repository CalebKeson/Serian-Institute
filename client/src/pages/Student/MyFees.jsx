// src/pages/Student/MyFees.jsx
// The signed-in student's own fees and payments.

import React, { useCallback } from 'react';
import { CreditCard, Receipt, Wallet } from 'lucide-react';
import { paymentAPI } from '../../services/paymentAPI';
import { formatCurrency, formatDate, getPaymentMethodInfo } from '../../utils/feeFormatter';
import { CARD, PAGE } from '../../utils/feesStyles';
import { useSection } from '../../utils/useSection';
import Figure from '../../components/Dashboard/Figure';
import { CourseFeeItem, LoadFailed, PageHeader, PageOutline } from '../../components/Fees/FeesKit';

const MyFees = () => {
  const load = useCallback(() => paymentAPI.getMyFees().then(response => response.data.data), []);
  const { data: fees, failed, reload } = useSection(load);

  return (
    <div className={PAGE}>
      <PageHeader title="My fees" note="What you have paid, and what is left for each course" />

      {failed ? <LoadFailed onRetry={reload}>Your fees could not be loaded. If this goes on, please contact the office.</LoadFailed>
        : !fees ? <PageOutline label="your fees" figures={3} /> : (
          <>
            <div className="grid sm:grid-cols-3 gap-5">
              <Figure isMain label="Paid" icon={CreditCard} value={formatCurrency(fees.totalPaid)}
                note={`From ${fees.payments.length} ${fees.payments.length === 1 ? 'payment' : 'payments'}`} />
              <Figure label="Fees" icon={Receipt} color="bg-violet-50 text-violet-700" value={formatCurrency(fees.totalFees)}
                note={`For ${fees.courses.length} ${fees.courses.length === 1 ? 'course' : 'courses'}`} />
              <Figure label="Balance" icon={Wallet} color="bg-orange-50 text-orange-700" value={formatCurrency(fees.totalBalance)}
                note={fees.totalBalance > 0 ? 'Still to pay' : 'Nothing owed'} />
            </div>

            <div className="grid xl:grid-cols-2 gap-5 items-start">
              <section className={`${CARD} p-5`}>
                <h2 className="font-semibold text-gray-900 mb-4">My courses</h2>
                {fees.courses.length ? (
                  <ul className="divide-y divide-gray-100">
                    {fees.courses.map(course => <CourseFeeItem key={course.courseId} course={course} />)}
                  </ul>
                ) : <p className="py-8 text-center text-sm text-gray-500">You are not enrolled in a course yet.</p>}
              </section>

              <section className={`${CARD} p-5`}>
                <h2 className="font-semibold text-gray-900 mb-4">My payments</h2>
                {fees.payments.length ? (
                  <ul className="divide-y divide-gray-100">
                    {fees.payments.map(payment => (
                      <li key={payment._id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-900">{payment.courseName || 'Course fee'}</p>
                          <p className="text-xs text-gray-500 mt-0.5 break-words">
                            {formatDate(payment.paymentDate)} · {getPaymentMethodInfo(payment.paymentMethod).label} · Receipt {payment.receiptNumber}
                            {payment.transactionId && ` · ${payment.transactionId}`}
                          </p>
                        </div>
                        <p className="text-sm font-semibold text-gray-900 whitespace-nowrap">{formatCurrency(payment.amount)}</p>
                      </li>
                    ))}
                  </ul>
                ) : <p className="py-8 text-center text-sm text-gray-500">No payments yet.</p>}
              </section>
            </div>

            <p className="text-sm text-gray-500">If something here looks wrong, please contact the finance office with your receipt.</p>
          </>
        )}
    </div>
  );
};

export default MyFees;
