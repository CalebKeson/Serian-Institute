// src/components/Money/CategoryDialog.jsx
// Adds or changes an expense category and its budget.

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import { getErrorMessage } from '../../services/courseListAPI';
import { expenseAPI } from '../../services/expenseAPI';
import { getDay, getToday } from '../../utils/days';
import { formatCurrency } from '../../utils/feeFormatter';
import { ICON_BUTTON, INPUT, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { useFormFields } from '../../utils/useFormFields';
import { Dialog, TextField } from '../Common/PageKit';

const TYPES = [['none', 'No budget'], ['recurring', 'A regular amount'], ['one-time', 'Planned items, each once']];
const PERIODS = [['monthly', 'Every month'], ['quarterly', 'Every three months'], ['yearly', 'Every year']];
const MONTHS = Array.from({ length: 12 }, (_, i) => [i + 1, new Date(2000, i, 1).toLocaleDateString('en-GB', { month: 'long' })]);

const explain = ({ budgetPeriod, budgetAmount, budgetStartMonth, budgetEndMonth }) => {
  const months = budgetEndMonth - budgetStartMonth + 1;
  const each = Number(budgetAmount) / { monthly: 1, quarterly: 3, yearly: months }[budgetPeriod];
  return each > 0 && months > 0 ? `${formatCurrency(Math.round(each))} a month, ${formatCurrency(Math.round(each * months))} a year` : '';
};

const CategoryDialog = ({ category, categories, onClose, onSaved }) => {
  const { form, field, setErrors } = useFormFields({
    name: category?.name || '',
    parentCategory: category?.parentCategory || '',
    description: category?.description || '',
    budgetType: category?.budgetType || 'none',
    budgetPeriod: category?.budgetPeriod || 'monthly',
    budgetAmount: category?.budgetAmount || '',
    budgetStartMonth: category?.budgetStartMonth || 1,
    budgetEndMonth: category?.budgetEndMonth || 12
  });
  const [items, setItems] = useState(() => (category?.oneTimeBudgets || []).map(item => ({ ...item, date: getDay(item.date) })));
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [isSaving, setIsSaving] = useState(false);
  const changeItem = (index, changes) => setItems(previous => previous.map((item, i) => (i === index ? { ...item, ...changes } : item)));

  // A category cannot go under itself or under one of its own
  const at = categories.findIndex(row => row._id === category?._id);
  const next = categories.findIndex((row, i) => i > at && row.depth <= category?.depth);
  const parents = at < 0 ? categories : [...categories.slice(0, at), ...(next < 0 ? [] : categories.slice(next))];

  const save = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!form.name.trim()) errors.name = 'Enter a name.';
    if (form.budgetType === 'recurring') {
      if (!(Number(form.budgetAmount) > 0)) errors.budgetAmount = 'Enter the amount.';
      if (Number(form.budgetStartMonth) > Number(form.budgetEndMonth)) errors.budgetEndMonth = 'This is before the first month.';
    }
    setErrors(errors);
    if (Object.keys(errors).length) return;
    if (form.budgetType === 'one-time' && items.some(item => !item.description.trim() || !(item.amount > 0) || !item.date)) {
      return toast.error('Finish each planned item, or remove it.');
    }

    setIsSaving(true);
    const changes = {
      ...form, isActive, parentCategory: form.parentCategory || null, budgetAmount: Number(form.budgetAmount) || 0,
      budgetStartMonth: Number(form.budgetStartMonth), budgetEndMonth: Number(form.budgetEndMonth),
      ...(form.budgetType === 'one-time' && { oneTimeBudgets: items.map(item => ({ ...item, amount: Number(item.amount) })) })
    };
    try {
      await (category ? expenseAPI.updateCategory(category._id, changes) : expenseAPI.createCategory(changes));
      toast.success(category ? 'Category saved' : 'Category added');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      title={category ? 'Edit category' : 'Add category'} onClose={onClose} width="max-w-lg"
      footer={(
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button type="submit" form="category" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : category ? 'Save changes' : 'Add category'}</button>
        </>
      )}
    >
      <form id="category" onSubmit={save} noValidate className="grid sm:grid-cols-2 gap-4">
        <TextField {...field('name')} label="Name" placeholder="Such as Rent" />
        <TextField
          {...field('parentCategory')} label="Under"
          options={[['', 'No other category'], ...parents.map(({ _id, name, depth }) => [_id, `${'\u2003'.repeat(depth)}${name}`])]}
        />
        <TextField {...field('description')} label="Description (optional)" className="sm:col-span-2" />
        <TextField {...field('budgetType')} label="Budget" options={TYPES} className="sm:col-span-2" />
        {form.budgetType === 'recurring' && (
          <>
            <TextField {...field('budgetAmount')} label="Amount (KSh)" type="number" min="0" inputMode="numeric" />
            <TextField {...field('budgetPeriod')} label="How often" options={PERIODS} />
            <TextField {...field('budgetStartMonth')} label="First month" options={MONTHS} />
            <TextField {...field('budgetEndMonth')} label="Last month" options={MONTHS} />
            {explain(form) && <p className="sm:col-span-2 text-sm text-gray-600">{explain(form)}</p>}
          </>
        )}
        {form.budgetType === 'one-time' && (
          <div className="sm:col-span-2 space-y-3">
            {items.map((item, i) => (
              <div key={item._id || i} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                <input
                  aria-label={`Planned item ${i + 1}`} placeholder="What it is" value={item.description}
                  onChange={event => changeItem(i, { description: event.target.value })} className={`${INPUT} col-span-3`}
                />
                <input
                  type="number" min="0" aria-label={`Amount of item ${i + 1}`} placeholder="Amount (KSh)" value={item.amount}
                  onChange={event => changeItem(i, { amount: event.target.value })} className={INPUT}
                />
                <input
                  type="date" aria-label={`Date of item ${i + 1}`} value={item.date}
                  onChange={event => changeItem(i, { date: event.target.value })} className={INPUT}
                />
                <button type="button" onClick={() => setItems(previous => previous.filter((_, index) => index !== i))} aria-label={`Remove item ${i + 1}`} className={ICON_BUTTON}>
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setItems(previous => [...previous, { description: '', amount: '', date: getToday() }])} className={SECONDARY}>
              <Plus className="w-4 h-4 mr-2" />Add planned item
            </button>
          </div>
        )}
        {category && (
          <label className="sm:col-span-2 flex items-center gap-2.5 text-sm text-gray-700">
            <input type="checkbox" checked={isActive} onChange={event => setIsActive(event.target.checked)} className="h-4 w-4 accent-blue-600" />
            Offer it for new expenses
          </label>
        )}
      </form>
    </Dialog>
  );
};

export default CategoryDialog;
