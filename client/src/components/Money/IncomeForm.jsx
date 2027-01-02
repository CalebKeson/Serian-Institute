// src/components/Money/IncomeForm.jsx
// The boxes for income other than fees, used to record it and to correct it.

import React, { useCallback, useState } from 'react';
import { Link } from 'react-router';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/courseListAPI';
import { directorAPI } from '../../services/directorAPI';
import { getDay, getToday } from '../../utils/days';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { DONORS, INCOME_STATUSES, METHODS, SOURCES, TERMS } from '../../utils/money';
import { useFormFields } from '../../utils/useFormFields';
import { useSection } from '../../utils/useSection';
import { FormActions, FormSection, TextField } from '../Common/PageKit';
import { TextArea } from './MoneyKit';

const CHOICES = SOURCES.filter(source => source.key !== 'fees');
const KIND_OPTIONS = [['equity', 'Shares'], ['loan', 'A loan'], ['donation', 'A gift']];

const start = (income, directorId) => ({
  sourceType: income?.sourceType || (directorId ? 'director_investment' : ''),
  amount: income?.amount ?? '',
  incomeDate: getDay(income?.incomeDate) || getToday(),
  paymentMethod: income?.paymentMethod || 'mpesa',
  reference: income?.reference || '',
  description: income?.description || '',
  notes: income?.notes || '',
  status: income?.status || 'received',
  directorId: income?.directorId?._id || directorId || '',
  investmentType: income?.investmentType || 'equity',
  repaymentTerms: income?.repaymentTerms || 'shares',
  interestRate: income?.interestRate ?? '',
  donorName: income?.donorName || '',
  donorType: income?.donorType || 'individual',
  grantReference: income?.grantReference || '',
  grantPeriod: income?.grantPeriod || ''
});

const check = (form) => {
  const errors = {};
  if (!form.sourceType) errors.sourceType = 'Choose where the money came from.';
  if (!(Number(form.amount) > 0)) errors.amount = 'Enter the amount.';
  if (!form.incomeDate) errors.incomeDate = 'Enter the date.';
  if (form.sourceType === 'director_investment') {
    if (!form.directorId) errors.directorId = 'Choose the director.';
    if (form.interestRate !== '' && !(form.interestRate >= 0 && form.interestRate <= 100)) errors.interestRate = 'Enter a rate from 0 to 100.';
  }
  if (['grant', 'donation'].includes(form.sourceType) && !form.donorName.trim()) errors.donorName = 'Say who gave it.';
  if (['auxiliary', 'other'].includes(form.sourceType) && !form.description.trim()) errors.description = 'Say what it was for.';
  return errors;
};

// Only what goes with the source is sent
const tidy = (form) => {
  const { directorId, investmentType, repaymentTerms, interestRate, donorName, donorType, grantReference, grantPeriod, ...shared } = form;
  const details = {
    director_investment: {
      directorId, investmentType, repaymentTerms, interestRate: investmentType === 'loan' && interestRate !== '' ? Number(interestRate) : null
    },
    grant: { donorName, donorType, grantReference, grantPeriod },
    donation: { donorName, donorType }
  }[form.sourceType];
  return { ...shared, amount: Number(form.amount), ...details };
};

const loadDirectors = async () => (await directorAPI.getDirectors()).data.data;

const DirectorFields = ({ form, field }) => {
  const { data: directors, failed } = useSection(loadDirectors);
  const choices = (directors || []).filter(director => director.isActive || director._id === form.directorId);
  if (directors && !choices.length) {
    return <p className="md:col-span-2 text-sm text-gray-600">There are no directors yet. <Link to="/directors/add" className="font-medium text-blue-600 hover:underline">Add one first</Link>.</p>;
  }
  return (
    <>
      <TextField
        {...field('directorId')} label="Director" disabled={!directors}
        options={[['', failed ? 'Could not be loaded' : directors ? 'Choose a director' : 'Loading…'], ...choices.map(({ _id, name }) => [_id, name])]}
      />
      <TextField {...field('investmentType')} label="What it is" options={KIND_OPTIONS} hint={form.investmentType === 'donation' ? 'Counts as income' : 'Not counted as income earned'} />
      {form.investmentType !== 'donation' && <TextField {...field('repaymentTerms')} label="Paid back as" options={TERMS} />}
      {form.investmentType === 'loan' && <TextField {...field('interestRate')} label="Interest a year, % (optional)" type="number" min="0" max="100" step="0.1" />}
    </>
  );
};

/** `onSave` sends the income and may throw; `onCancel` leaves the page */
const IncomeForm = ({ income, directorId, onSave, onCancel }) => {
  const { form, setForm, setErrors, field } = useFormFields(start(income, directorId));
  const [isSaving, setIsSaving] = useState(false);
  const { sourceType } = form;
  const { error: sourceError } = field('sourceType');

  const choose = useCallback((key) => {
    setForm(previous => ({ ...previous, sourceType: key }));
    setErrors({});
  }, [setForm, setErrors]);

  const save = async (submit) => {
    submit.preventDefault();
    const errors = check(form);
    if (Object.keys(errors).length) {
      setErrors(errors);
      return toast.error(Object.values(errors)[0]);
    }
    setIsSaving(true);
    try {
      await onSave(tidy(form));
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="space-y-5">
      {!income && (
        <FormSection title="Where the money came from" note="Student fees are not recorded here. They follow from the payment.">
          <div role="radiogroup" aria-label="Where the money came from" className="md:col-span-2 grid sm:grid-cols-2 xl:grid-cols-5 gap-3">
            {CHOICES.map(({ key, label, note, icon }) => {
              const Icon = icon;
              const isChosen = key === sourceType;
              return (
                <label
                  key={key}
                  className={`flex xl:flex-col items-start gap-3 p-4 rounded-xl border cursor-pointer has-focus-visible:ring-2 has-focus-visible:ring-blue-500 ${
                    isChosen ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600' : 'border-gray-200 hover:border-blue-300'}`}
                >
                  <input type="radio" name="sourceType" value={key} checked={isChosen} onChange={() => choose(key)} className="sr-only" />
                  <Icon className={`w-5 h-5 flex-shrink-0 ${isChosen ? 'text-blue-700' : 'text-gray-500'}`} />
                  <span>
                    <span className="block text-sm font-medium text-gray-900">{label}</span>
                    <span className="block text-xs text-gray-600">{note}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {sourceError && <p className="md:col-span-2 text-sm text-red-600">{sourceError}</p>}
        </FormSection>
      )}
      {sourceType && (
        <>
          {sourceType === 'director_investment' && <FormSection title="The investment"><DirectorFields form={form} field={field} /></FormSection>}
          {['grant', 'donation'].includes(sourceType) && (
            <FormSection title="Who gave it">
              <TextField {...field('donorName')} label="Name" placeholder="A person or an organization" />
              <TextField {...field('donorType')} label="They are" options={DONORS} />
              {sourceType === 'grant' && (
                <>
                  <TextField {...field('grantReference')} label="Grant reference (optional)" />
                  <TextField {...field('grantPeriod')} label="Grant period (optional)" placeholder="Such as 2026 to 2027" />
                </>
              )}
            </FormSection>
          )}
          <FormSection title="The money">
            <TextField {...field('amount')} label="Amount (KSh)" type="number" min="0" inputMode="decimal" />
            <TextField {...field('incomeDate')} label="Date" type="date" />
            <TextField {...field('paymentMethod')} label="Paid by" options={METHODS} />
            <TextField {...field('reference')} label="Reference (optional)" placeholder="M-Pesa code or bank reference" />
            <TextField {...field('status')} label="Status" options={INCOME_STATUSES} hint="Only money received is counted" />
            <TextField
              {...field('description')} placeholder="What it was for"
              label={['auxiliary', 'other'].includes(sourceType) ? 'Description' : 'Description (optional)'}
            />
            <TextArea {...field('notes')} label="Notes (optional)" />
          </FormSection>
        </>
      )}
      <FormActions>
        <button type="button" onClick={onCancel} className={SECONDARY}>Cancel</button>
        <button type="submit" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : income ? 'Save changes' : 'Record income'}</button>
      </FormActions>
    </form>
  );
};

export default IncomeForm;
