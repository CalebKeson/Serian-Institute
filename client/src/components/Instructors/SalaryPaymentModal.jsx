// src/components/Instructors/SalaryPaymentModal.jsx
import React, { useState } from 'react';
import { useInstructorStore } from '../../stores/instructorStore';
import { formatCurrency } from '../../utils/feeFormatter';
import { INPUT, LABEL, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { nameMonth } from '../../utils/statusBadges';
import { useFormFields } from '../../utils/useFormFields';
import { Dialog, TextField } from '../Common/PageKit';

const METHODS = ['Bank Transfer', 'Cheque', 'Cash', 'Mobile Money'].map(method => [method, method]);
// This month and the eleven before it
const getMonths = () => Array.from({ length: 12 }, (_, i) => {
  const today = new Date();
  const month = nameMonth(new Date(today.getFullYear(), today.getMonth() - i, 1));
  return [month, month];
});

const SalaryPaymentModal = ({ instructor, onClose, onSuccess }) => {
  const recordSalaryPayment = useInstructorStore(s => s.recordSalaryPayment);
  const { form, field, setErrors } = useFormFields({
    amount: '', paidForMonth: nameMonth(), paymentMethod: 'Bank Transfer', transactionReference: '', notes: ''
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const amount = Number(form.amount);
    const errors = {};
    if (!(amount > 0)) errors.amount = 'Enter the amount paid';
    else if (amount > instructor.salary) errors.amount = `This is more than the monthly salary of ${formatCurrency(instructor.salary)}`;
    setErrors(errors);
    if (Object.keys(errors).length) return;

    setIsSaving(true);
    const result = await recordSalaryPayment(instructor._id, { ...form, amount });
    setIsSaving(false);
    if (!result.success) return; // the store has shown why
    onSuccess();
    onClose();
  };

  return (
    <Dialog
      title="Record salary payment" onClose={onClose}
      note={`${[instructor.user?.name, instructor.employeeId].filter(Boolean).join(' · ')} · ${instructor.salary ? `${formatCurrency(instructor.salary)} a month` : 'No salary set'}`}
      footer={(
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button type="submit" form="salary-payment" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Record payment'}</button>
        </>
      )}
    >
      <form id="salary-payment" onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextField {...field('amount')} type="number" inputMode="numeric" min="0" label="Amount paid (KSh) *" />
        <TextField {...field('paidForMonth')} label="For which month" options={getMonths()} />
        <TextField {...field('paymentMethod')} label="Paid by" options={METHODS} />
        <TextField {...field('transactionReference')} label="Reference (optional)" />
        <div>
          <label htmlFor="notes" className={LABEL}>Notes (optional)</label>
          <textarea id="notes" name="notes" rows="2" value={form.notes} onChange={field('notes').onChange} className={`${INPUT} !h-auto py-2`} />
        </div>
      </form>
    </Dialog>
  );
};

export default SalaryPaymentModal;
