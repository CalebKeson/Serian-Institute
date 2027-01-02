// src/components/Money/PayExpenseDialog.jsx
// Marks an approved expense as paid. Saying which income paid for it is optional.

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { incomeAPI } from '../../services/incomeAPI';
import { getToday, nameDay } from '../../utils/days';
import { formatCurrency } from '../../utils/feeFormatter';
import { ICON_BUTTON, INPUT, PRIMARY, SECONDARY, SELECT } from '../../utils/feesStyles';
import { getPayer, METHODS } from '../../utils/money';
import { useFormFields } from '../../utils/useFormFields';
import { useSection } from '../../utils/useSection';
import { Dialog, TextField } from '../Common/PageKit';

const MOST = 500;
const loadUnused = async () => (await incomeAPI.getIncome({ unused: true, limit: MOST })).data.data;

/** `onPay` sends { paymentDate, paymentMethod, fundingSources } and shows any error itself */
const PayExpenseDialog = ({ expense, onPay, onClose, isBusy }) => {
  const { form, field, setErrors } = useFormFields({ paymentDate: getToday(), paymentMethod: expense.paymentMethod });
  const [sources, setSources] = useState([]);
  const [problem, setProblem] = useState('');
  const { data: income, failed } = useSection(loadUnused);

  const total = sources.reduce((sum, source) => sum + (Number(source.amount) || 0), 0);
  const left = expense.totalAmount - total;
  const find = (id) => income?.find(row => row._id === id);
  const chosen = sources.map(source => source.id);

  const change = (index, changes) => {
    setProblem('');
    setSources(previous => previous.map((source, i) => (i === index ? { ...source, ...changes } : source)));
  };
  // Fills in as much as the money chosen can still cover
  const choose = (index, id) => {
    const others = total - (Number(sources[index].amount) || 0);
    change(index, { id, amount: id ? Math.max(0, Math.min(find(id).unallocatedAmount, expense.totalAmount - others)) : '' });
  };

  const save = (event) => {
    event.preventDefault();
    if (!form.paymentDate) return setErrors({ paymentDate: 'Enter the date it was paid.' });
    if (sources.some(({ id, amount }) => !id || !(amount > 0))) return setProblem('Finish each line, or remove it.');
    const short = sources.find(({ id, amount }) => amount > find(id).unallocatedAmount);
    if (short) return setProblem(`Only ${formatCurrency(find(short.id).unallocatedAmount)} is left from ${getPayer(find(short.id))}.`);
    if (sources.length && Math.abs(left) > 0.01) {
      return setProblem(left > 0 ? `${formatCurrency(left)} is still not covered.` : `That is ${formatCurrency(-left)} too much.`);
    }
    onPay({ ...form, fundingSources: sources.map(({ id, amount }) => ({ incomeTransactionId: id, amount: Number(amount) })) });
  };

  return (
    <Dialog
      title="Mark as paid" note={`${expense.vendor} · ${formatCurrency(expense.totalAmount)}`} onClose={onClose} width="max-w-lg"
      footer={(
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button type="submit" form="pay-expense" disabled={isBusy} className={PRIMARY}>{isBusy ? 'Saving…' : 'Mark as paid'}</button>
        </>
      )}
    >
      <form id="pay-expense" onSubmit={save} noValidate className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <TextField {...field('paymentDate')} label="Paid on" type="date" />
          <TextField {...field('paymentMethod')} label="Paid by" options={METHODS} />
        </div>
        <fieldset className="pt-4 border-t border-gray-200">
          <legend className="sr-only">Money used</legend>
          <p aria-hidden="true" className="text-sm font-medium text-gray-900">Money used (optional)</p>
          <p className="mt-0.5 text-sm text-gray-500">Choose which income paid for this, or leave it out.</p>
          <ul className="mt-3 space-y-2">
            {sources.map(({ id, amount }, i) => (
              <li key={i} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <select aria-label={`Income ${i + 1}`} value={id} onChange={event => choose(i, event.target.value)} className={`${SELECT} w-full sm:flex-1 min-w-0`}>
                  <option value="">Choose income</option>
                  {income.filter(row => row._id === id || !chosen.includes(row._id)).map(row => (
                    <option key={row._id} value={row._id}>{getPayer(row)}, {nameDay(row.incomeDate)} ({formatCurrency(row.unallocatedAmount)} left)</option>
                  ))}
                </select>
                <input
                  type="number" min="0" aria-label={`Amount from income ${i + 1}`} value={amount} onChange={event => change(i, { amount: event.target.value })}
                  className={`${INPUT} !w-28 flex-1 sm:flex-none`}
                />
                <button type="button" onClick={() => { setProblem(''); setSources(previous => previous.filter((_, at) => at !== i)); }} aria-label={`Remove income ${i + 1}`} className={ICON_BUTTON}>
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button" disabled={!income?.length} onClick={() => setSources(previous => [...previous, { id: '', amount: '' }])}
            className={`${SECONDARY} ${sources.length ? 'mt-3' : ''}`}
          >
            <Plus className="w-4 h-4 mr-2" />Choose income
          </button>
          {failed && <p className="mt-2 text-sm text-red-600">The income could not be loaded.</p>}
          {problem && <p role="alert" className="mt-3 text-sm text-red-600">{problem}</p>}
        </fieldset>
      </form>
    </Dialog>
  );
};

export default PayExpenseDialog;
