// src/components/Referral/BonusDialog.jsx
// A window to write down a bonus that was paid.

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/courseListAPI';
import { referralAPI } from '../../services/referralAPI';
import { formatCurrency } from '../../utils/feeFormatter';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { nameStudents } from '../../utils/referrers';
import { useFormFields } from '../../utils/useFormFields';
import { Dialog, TextField } from '../Common/PageKit';

const BonusDialog = ({ referrer, onClose, onSaved }) => {
  const { form, setErrors, field } = useFormFields({ amount: String(referrer.bonusOwed), paymentReference: '' });
  const [isSaving, setIsSaving] = useState(false);

  const save = async (submit) => {
    submit.preventDefault();
    const amount = Number(form.amount);
    if (!(amount > 0)) return setErrors({ amount: 'Enter how much was paid.' });
    if (amount > referrer.bonusOwed) return setErrors({ amount: `Only ${formatCurrency(referrer.bonusOwed)} is owed.` });

    setIsSaving(true);
    try {
      const { data } = await referralAPI.payBonus(referrer._id, { amount, paymentReference: form.paymentReference });
      toast.success(data.message);
      onSaved();
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      title="Record a bonus payment" onClose={onClose}
      note={`${referrer.referrerName} sent ${nameStudents(referrer.totalReferrals)} and is owed ${formatCurrency(referrer.bonusOwed)}`}
      footer={(
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button type="submit" form="bonus-form" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Record payment'}</button>
        </>
      )}
    >
      <form id="bonus-form" onSubmit={save} noValidate className="space-y-4">
        <TextField {...field('amount')} label="Amount (KSh)" type="number" min="0" inputMode="decimal" hint="Less than what is owed is fine" />
        <TextField {...field('paymentReference')} label="Reference (optional)" placeholder="Such as the M-Pesa code" />
        <p className="text-sm text-gray-600">This does not go into Expenses. Record it there too if it should count as money spent.</p>
      </form>
    </Dialog>
  );
};

export default BonusDialog;
