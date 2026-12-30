import { useEffect, useState } from 'react';
import { Receipt, Wallet } from 'lucide-react';
import { paymentAPI } from '../../services/paymentAPI';
import {
  formatCurrency, formatDate, getFeeStatusBadge, getOwedLabel, getPaymentMethodInfo
} from '../../utils/feeFormatter';

const CARD = 'bg-white rounded-xl border border-gray-200';

const Outline = () => (
  <div className="animate-pulse" aria-busy="true" aria-label="Loading your fees">
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
      {[1, 2, 3].map(n => <div key={n} className="h-24 bg-gray-200 rounded-xl" />)}
    </div>
    <div className="h-40 bg-gray-200 rounded-xl mb-6" />
    <div className="h-56 bg-gray-200 rounded-xl" />
  </div>
);

const Total = ({ label, amount, color }) => (
  <div className={`${CARD} p-4`}>
    <p className="text-sm text-gray-500">{label}</p>
    <p className={`mt-1 text-2xl font-bold ${color}`}>{formatCurrency(amount)}</p>
  </div>
);

const CourseFee = ({ course }) => {
  const badge = getFeeStatusBadge(course.status);
  const percentage = Math.max(0, Math.min(100, Math.round(course.percentage || 0)));

  return (
    <li className="p-4 sm:px-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-gray-900">{course.courseName}</p>
          {course.admissionNumber && (
            <p className="text-xs font-mono text-gray-500 mt-0.5">{course.admissionNumber}</p>
          )}
        </div>
        <span className={`px-2 py-1 text-xs rounded-full whitespace-nowrap ${badge.color}`}>{badge.label}</span>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-gray-500">Fee</dt>
          <dd className="font-medium text-gray-900">{formatCurrency(course.price)}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Paid</dt>
          <dd className="font-medium text-green-600">{formatCurrency(course.paid)}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Balance</dt>
          <dd className={`font-medium ${course.balance > 0 ? 'text-orange-600' : 'text-gray-900'}`}>
            {formatCurrency(course.balance)}
          </dd>
        </div>
      </dl>
      {course.unpaidOnLeaving > 0 && (
        <p className="mt-2 text-xs text-gray-500">
          {formatCurrency(course.unpaidOnLeaving)} {getOwedLabel(course.status)}
        </p>
      )}

      <div
        className="mt-3 h-1.5 bg-gray-200 rounded-full"
        role="progressbar"
        aria-label={`Paid for ${course.courseName}`}
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-1.5 bg-green-600 rounded-full" style={{ width: `${percentage}%` }} />
      </div>
    </li>
  );
};

const PaymentRow = ({ payment }) => (
  <li className="p-4 sm:px-6 flex items-start justify-between gap-3">
    <div className="min-w-0">
      <p className="text-sm font-medium text-gray-900">{payment.courseName || 'Course fee'}</p>
      <p className="text-xs text-gray-500 mt-0.5">
        {formatDate(payment.paymentDate)} • {payment.paymentMethod === 'bank_transfer'
          ? 'Bank Transfer'
          : getPaymentMethodInfo(payment.paymentMethod).label}
      </p>
      <p className="text-xs text-gray-500 mt-0.5 break-words">
        Receipt {payment.receiptNumber}
        {payment.transactionId && ` • ${payment.transactionId}`}
      </p>
    </div>
    <p className="text-sm font-semibold text-green-600 whitespace-nowrap">{formatCurrency(payment.amount)}</p>
  </li>
);

const MyFees = () => {
  const [fees, setFees] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    paymentAPI.getMyFees()
      .then(({ data }) => current && setFees(data.data))
      .catch(err => current && setError(err.response?.data?.message || 'Your fees could not be loaded.'));
    return () => { current = false; };
  }, [attempt]);

  const retry = () => {
    setError('');
    setAttempt(n => n + 1);
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Wallet className="w-6 h-6 text-green-600" />
          My Fees
        </h1>
        <p className="text-gray-500 text-sm mt-1">What you have paid and what is left for each course</p>
      </div>

      {error ? (
        <div className={`${CARD} p-8 text-center`}>
          <p className="text-gray-700">{error}</p>
          <button onClick={retry} className="mt-3 text-sm font-medium text-blue-600 hover:text-blue-800">
            Try again
          </button>
        </div>
      ) : !fees ? <Outline /> : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <Total label="Total fees" amount={fees.totalFees} color="text-gray-900" />
            <Total label="Paid" amount={fees.totalPaid} color="text-green-600" />
            <Total
              label="Balance"
              amount={fees.totalBalance}
              color={fees.totalBalance > 0 ? 'text-orange-600' : 'text-gray-900'}
            />
          </div>

          <section className={`${CARD} mb-6`}>
            <h2 className="px-4 sm:px-6 py-4 border-b border-gray-200 font-semibold text-gray-900">My courses</h2>
            {fees.courses.length ? (
              <ul className="divide-y divide-gray-200">
                {fees.courses.map(course => <CourseFee key={course.courseId} course={course} />)}
              </ul>
            ) : (
              <p className="p-8 text-center text-gray-500">You are not enrolled in a course yet.</p>
            )}
          </section>

          <section className={CARD}>
            <h2 className="px-4 sm:px-6 py-4 border-b border-gray-200 font-semibold text-gray-900 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-gray-500" />
              My payments
            </h2>
            {fees.payments.length ? (
              <ul className="divide-y divide-gray-200">
                {fees.payments.map(payment => <PaymentRow key={payment._id} payment={payment} />)}
              </ul>
            ) : (
              <p className="p-8 text-center text-gray-500">No payments yet.</p>
            )}
          </section>

          <p className="mt-4 text-sm text-gray-500">
            If something here looks wrong, please contact the finance office with your receipt.
          </p>
        </>
      )}
    </div>
  );
};

export default MyFees;
