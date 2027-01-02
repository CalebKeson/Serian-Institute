// src/components/Money/ExpenseForm.jsx
// The boxes for an expense and its items, used to record one and to correct one.

import React, { useState } from 'react';
import { Link } from 'react-router';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import { getErrorMessage } from '../../services/courseListAPI';
import { expenseAPI } from '../../services/expenseAPI';
import { getDay, getToday } from '../../utils/days';
import { formatCurrency } from '../../utils/feeFormatter';
import { ICON_BUTTON, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { METHODS } from '../../utils/money';
import { useFormFields } from '../../utils/useFormFields';
import { useSection } from '../../utils/useSection';
import { FormActions, FormSection, TextField } from '../Common/PageKit';
import { TextArea } from './MoneyKit';

const STEPS = [['draft', 'A draft, to finish later'], ['pending', 'Waiting for approval'], ['paid', 'Already paid']];
const BUTTONS = { draft: 'Save draft', pending: 'Send for approval', paid: 'Record expense' };

let lastKey = 0;
const newItem = (item) => {
  lastKey += 1;
  return {
    key: lastKey, category: item?.category?._id || '', description: item?.description || '',
    quantity: item?.quantity ?? 1, unitPrice: item?.unitPrice ?? ''
  };
};

const start = (expense) => ({
  vendor: expense?.vendor || '',
  description: expense?.description || '',
  expenseDate: getDay(expense?.expenseDate) || getToday(),
  paymentMethod: expense?.paymentMethod || 'mpesa',
  notes: expense?.notes || '',
  status: 'draft',
  paymentDate: ''
});

const getAmount = (item) => Math.round((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0) * 100) / 100;
const isComplete = (item) => item.category && item.description.trim() && item.quantity > 0 && item.unitPrice > 0;

const loadCategories = async () => (await expenseAPI.getCategories()).data.data;

const ItemRow = ({ item, number, categories, onChange, onRemove, isWrong }) => {
  const box = (name, label, rest) => (
    <TextField
      name={`item-${item.key}-${name}`} label={label} value={item[name]} onChange={event => onChange({ [name]: event.target.value })}
      error={isWrong && (['quantity', 'unitPrice'].includes(name) ? !(item[name] > 0) : !item[name].trim()) ? 'Needed' : ''} {...rest}
    />
  );
  return (
    <li className="py-4 first:pt-0 grid grid-cols-2 xl:grid-cols-12 gap-3 items-start">
      <div className="col-span-2 xl:col-span-3">
        {box('category', 'Category', { options: [['', 'Choose one'], ...categories.map(({ _id, name, depth }) => [_id, `${'\u2003'.repeat(depth)}${name}`])] })}
      </div>
      <div className="col-span-2 xl:col-span-4">{box('description', 'What was bought')}</div>
      <div className="xl:col-span-1">{box('quantity', 'Quantity', { type: 'number', min: '0', inputMode: 'decimal' })}</div>
      <div className="xl:col-span-2">{box('unitPrice', 'Price each (KSh)', { type: 'number', min: '0', inputMode: 'decimal' })}</div>
      <div className="col-span-2 flex items-center justify-between xl:justify-end gap-2 xl:pt-8">
        <span className="text-sm font-semibold text-gray-900 whitespace-nowrap">{formatCurrency(getAmount(item))}</span>
        <button type="button" onClick={onRemove} disabled={!onRemove} aria-label={`Remove item ${number}`} title="Remove" className={ICON_BUTTON}>
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </li>
  );
};

/** `onSave` sends the expense and may throw; `onCancel` leaves the page */
const ExpenseForm = ({ expense, onSave, onCancel }) => {
  const { form, setErrors, field } = useFormFields(start(expense));
  const [items, setItems] = useState(() => (expense?.items.length ? expense.items : [undefined]).map(newItem));
  const [isChecked, setIsChecked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { data, failed } = useSection(loadCategories);

  const used = new Set(items.map(item => item.category));
  const categories = (data || []).filter(category => category.isActive || used.has(category._id));
  const change = (key, changes) => setItems(previous => previous.map(item => (item.key === key ? { ...item, ...changes } : item)));

  const save = async (submit) => {
    submit.preventDefault();
    const errors = {};
    if (!form.vendor.trim()) errors.vendor = 'Say who was paid.';
    if (!form.description.trim()) errors.description = 'Say what it was for.';
    if (!form.expenseDate) errors.expenseDate = 'Enter the date.';
    const isWrong = !items.every(isComplete);
    setErrors(errors);
    setIsChecked(true);
    if (Object.keys(errors).length || isWrong) return toast.error(Object.values(errors)[0] || 'Finish every item, or remove it.');

    setIsSaving(true);
    const { status, paymentDate, ...rest } = form;
    try {
      await onSave({
        ...rest,
        items: items.map(({ category, description, quantity, unitPrice }) => ({ category, description, quantity: Number(quantity), unitPrice: Number(unitPrice) })),
        ...(!expense && { status, ...(status === 'paid' && { paymentDate: paymentDate || form.expenseDate }) })
      });
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="space-y-5">
      <FormSection title="The expense">
        <TextField {...field('vendor')} label="Paid to" placeholder="A shop, company or person" />
        <TextField {...field('description')} label="What it was for" />
        <TextField {...field('expenseDate')} label="Date" type="date" />
        <TextField {...field('paymentMethod')} label="Paid by" options={METHODS} />
        <TextArea {...field('notes')} label="Notes (optional)" rows={2} />
      </FormSection>
      <FormSection title="Items" note="Each one goes to a category, so you can see where the money goes">
        <div className="md:col-span-2">
          {failed && <p className="mb-4 text-sm text-red-600">The categories could not be loaded. Reload the page.</p>}
          {data && !categories.length && (
            <p className="mb-4 text-sm text-gray-600">
              There are no categories yet. <Link to="/expenses/categories" className="font-medium text-blue-600 hover:underline">Add one first</Link>.
            </p>
          )}
          <ul className="divide-y divide-gray-100">
            {items.map((item, i) => (
              <ItemRow
                key={item.key} item={item} number={i + 1} categories={categories} isWrong={isChecked} onChange={changes => change(item.key, changes)}
                onRemove={items.length > 1 ? () => setItems(previous => previous.filter(({ key }) => key !== item.key)) : undefined}
              />
            ))}
          </ul>
          <div className="mt-2 pt-4 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={() => { setItems(previous => [...previous, newItem()]); setIsChecked(false); }} className={SECONDARY}>
              <Plus className="w-4 h-4 mr-2" />Add another item
            </button>
            <p className="text-sm text-gray-600">Total <strong className="ml-2 text-lg text-gray-900">{formatCurrency(items.reduce((sum, item) => sum + getAmount(item), 0))}</strong></p>
          </div>
        </div>
      </FormSection>
      {!expense && (
        <FormSection title="Where it stands">
          <TextField {...field('status')} label="Save it as" options={STEPS} hint="It counts as spent once approved or paid" />
          {form.status === 'paid' && (
            <TextField {...field('paymentDate')} value={form.paymentDate || form.expenseDate} label="Paid on" type="date" />
          )}
        </FormSection>
      )}
      <FormActions>
        <button type="button" onClick={onCancel} className={SECONDARY}>Cancel</button>
        <button type="submit" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : expense ? 'Save changes' : BUTTONS[form.status]}</button>
      </FormActions>
    </form>
  );
};

export default ExpenseForm;
