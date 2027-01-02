// src/components/Money/RepaymentDialog.jsx
// Records money the college paid to a director.

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/courseListAPI';
import { directorAPI } from '../../services/directorAPI';
import { getToday } from '../../utils/days';
import { formatCurrency } from '../../utils/feeFormatter';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { METHODS } from '../../utils/money';
import { useFormFields } from '../../utils/useFormFields';
import { Dialog, TextField } from '../Common/PageKit';

const RepaymentDialog = ({ director, onClose, onSaved }) => {
  const { owed } = director.money;
  const { form, field, setErrors } = useFormFields({
    type: owed > 0 ? 'repayment' : 'dividend', amount: '', paymentDate: getToday(), paymentMethod: 'bank_transfer', reference: '', description: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const isLoan = form.type === 'repayment';

  const save = async (event) => {
    event.preventDefault();
    const amount = Number(form.amount);
    const errors = {};
    if (!(amount > 0)) errors.amount = 'Enter the amount.';
    else if (isLoan && amount > owed) errors.amount = `Only ${formatCurrency(owed)} is owed.`;
    if (!form.paymentDate) errors.paymentDate = 'Enter the date.';
    setErrors(errors);
    if (Object.keys(errors).length) return;
    setIsSaving(true);
    try {
      const { data } = await directorAPI.addRepayment(director._id, { ...form, amount });
      toast.success(data.message);
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      title="Record payment to director" note={`${director.name} · ${formatCurrency(owed)} owed in loans`} onClose={onClose} width="max-w-lg"
      footer={(
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button type="submit" form="repayment" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Record payment'}</button>
        </>
      )}
    >
      <form id="repayment" onSubmit={save} noValidate className="grid sm:grid-cols-2 gap-4">
        <TextField
          {...field('type')} label="What it is" className="sm:col-span-2" options={[...(owed > 0 ? [['repayment', 'Part of a loan paid back']] : []), ['dividend', 'A dividend']]}
          hint={isLoan ? 'Leave out any interest. Record that as an expense.' : 'A share of the profit'}
        />
        <TextField {...field('amount')} label="Amount (KSh)" type="number" min="0" inputMode="decimal" />
        <TextField {...field('paymentDate')} label="Paid on" type="date" />
        <TextField {...field('paymentMethod')} label="Paid by" options={METHODS} />
        <TextField {...field('reference')} label="Reference (optional)" />
        <TextField {...field('description')} label="Notes (optional)" className="sm:col-span-2" />
      </form>
    </Dialog>
  );
};

export default RepaymentDialog;
