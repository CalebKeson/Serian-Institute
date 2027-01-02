// src/components/Referral/ReferrerDetails.jsx
// A window with one referrer's details, students and bonus payments.

import React, { useState } from 'react';
import { Link } from 'react-router';
import toast from 'react-hot-toast';
import { Undo2 } from 'lucide-react';
import { getErrorMessage } from '../../services/courseListAPI';
import { referralAPI } from '../../services/referralAPI';
import { formatCurrency } from '../../utils/feeFormatter';
import { ICON_BUTTON, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { formatDay } from '../../utils/formatDay';
import { getType } from '../../utils/referrers';
import { getStudentStatus } from '../../utils/statusBadges';
import { Badge, Dialog, Facts } from '../Common/PageKit';

const List = ({ title, empty, children }) => (
  <section className="mt-6">
    <h3 className="font-semibold text-gray-900">{title}</h3>
    {children.length ? <ul className="mt-2 max-h-56 overflow-y-auto divide-y divide-gray-100">{children}</ul> : <p className="mt-1 text-sm text-gray-500">{empty}</p>}
  </section>
);

/** `onChanged` is called after a payment is removed, which also closes the window */
const ReferrerDetails = ({ referrer, onClose, onPay, onChanged }) => {
  const [removing, setRemoving] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  const remove = async () => {
    setIsBusy(true);
    try {
      const { data } = await referralAPI.removeBonus(referrer._id, removing._id);
      toast.success(data.message);
      onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsBusy(false);
    }
  };

  return (
    <Dialog
      title={referrer.referrerName} note={`${getType(referrer.referrerType)} · ${referrer.referrerCode || 'No code'}`} width="max-w-2xl" onClose={onClose}
      footer={removing ? (
        <>
          <p className="mr-auto self-center text-sm text-gray-700">Remove the payment of {formatCurrency(removing.amount)}? It will be owed again.</p>
          <button type="button" onClick={() => setRemoving(null)} className={SECONDARY}>Keep it</button>
          <button type="button" onClick={remove} disabled={isBusy} className={PRIMARY}>{isBusy ? 'Removing…' : 'Remove'}</button>
        </>
      ) : (
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Close</button>
          {referrer.bonusOwed > 0 && <button type="button" onClick={onPay} className={PRIMARY}>Record a bonus payment</button>}
        </>
      )}
    >
      <Facts
        columns="grid-cols-2 sm:grid-cols-3"
        items={[
          ['Bonus for each student', formatCurrency(referrer.bonusPerStudent)],
          ['Earned', formatCurrency(referrer.bonusEarned)], ['Still to pay', formatCurrency(referrer.bonusOwed)],
          ['Phone', referrer.referrerContact], ['Email', referrer.referrerEmail],
          ...(referrer.referrerDepartment ? [['Department', referrer.referrerDepartment]] : []),
          ['Added', `${formatDay(referrer.createdAt)}${referrer.createdBy ? ` by ${referrer.createdBy.name}` : ''}`]
        ]}
      />
      {referrer.notes && <p className="mt-4 text-sm text-gray-700 whitespace-pre-line break-words">{referrer.notes}</p>}

      <List title={`Students sent (${referrer.studentsReferred.length})`} empty="None yet. Choose this referrer when adding a student.">
        {referrer.studentsReferred.map(({ _id, name, admissionNumber, status }) => (
          <li key={_id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0">
              <Link to={`/students/${_id}`} className="font-medium text-gray-900 hover:text-blue-700 hover:underline">{name}</Link>
              <span className="block text-xs text-gray-500">{admissionNumber}</span>
            </span>
            <Badge {...getStudentStatus(status)} />
          </li>
        ))}
      </List>
      <List title="Bonus payments" empty="Nothing has been paid yet.">
        {(referrer.bonusPayments || []).map(payment => (
          <li key={payment._id} className="py-2 flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0">
              <span className="font-medium text-gray-900">{formatCurrency(payment.amount)}</span>
              <span className="block text-xs text-gray-500">
                {[formatDay(payment.paidAt), payment.reference, payment.paidBy && `recorded by ${payment.paidBy.name}`].filter(Boolean).join(' · ')}
              </span>
            </span>
            <button type="button" onClick={() => setRemoving(payment)} aria-label={`Remove the payment of ${formatCurrency(payment.amount)}`} title="Recorded by mistake" className={ICON_BUTTON}>
              <Undo2 className="w-4 h-4" />
            </button>
          </li>
        ))}
      </List>
    </Dialog>
  );
};

export default ReferrerDetails;
