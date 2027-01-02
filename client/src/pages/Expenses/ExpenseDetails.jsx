// src/pages/Expenses/ExpenseDetails.jsx
// One expense, and its way from draft to paid.

import React, { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import toast from 'react-hot-toast';
import { CheckCircle, Circle, Edit, Trash2 } from 'lucide-react';
import { Badge, Card, ConfirmDelete, Dialog, Facts, NotFound, ProfileOutline } from '../../components/Common/PageKit';
import { PageHeader } from '../../components/Fees/FeesKit';
import { Head, MoneyCell, PrintButton } from '../../components/Money/MoneyKit';
import PayExpenseDialog from '../../components/Money/PayExpenseDialog';
import { getErrorMessage } from '../../services/courseListAPI';
import { expenseAPI } from '../../services/expenseAPI';
import { nameDay } from '../../utils/days';
import { formatCurrency } from '../../utils/feeFormatter';
import { DANGER, PAGE, PRIMARY, SECONDARY, TABLE, TD } from '../../utils/feesStyles';
import { formatDay } from '../../utils/formatDay';
import { getExpenseStatus, getMethod, getPayer } from '../../utils/money';
import { useSection } from '../../utils/useSection';

const LINK = 'font-medium text-blue-600 hover:text-blue-800 hover:underline';

const Progress = ({ expense }) => {
  const steps = [
    ['Recorded', expense.createdAt, expense.createdBy],
    ['Sent for approval', expense.submittedAt, expense.submittedBy],
    ['Approved', expense.approvedAt, expense.approvedBy],
    ['Paid', expense.paidAt, expense.paidBy]
  ];
  return (
    <ol className="space-y-4 text-sm">
      {steps.map(([label, date, person]) => {
        const Icon = date ? CheckCircle : Circle;
        return (
          <li key={label} className="flex gap-3">
            <Icon className={`w-5 h-5 flex-shrink-0 ${date ? 'text-emerald-600' : 'text-gray-400'}`} />
            <div>
              <p className={date ? 'font-medium text-gray-900' : 'text-gray-500'}>{label}</p>
              {date && <p className="text-gray-500">{formatDay(date)}{person?.name && ` by ${person.name}`}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
};

const Items = ({ expense }) => (
  <Card title="Items" isFlush>
    <div className="relative overflow-x-auto">
      <table className={TABLE}>
        <Head titles={['Item', 'Category', ['Quantity', 'right'], ['Price each', 'right'], ['Amount', 'right']]} />
        <tbody className="divide-y divide-gray-100 text-gray-700">
          {expense.items.map(item => (
            <tr key={item._id}>
              <td className={`${TD} pl-5 min-w-40 font-medium text-gray-900`}>{item.description}</td>
              <td className={TD}>{item.category?.name || 'Unknown category'}</td>
              <MoneyCell>{item.quantity.toLocaleString()}</MoneyCell>
              <MoneyCell>{formatCurrency(item.unitPrice)}</MoneyCell>
              <MoneyCell className="font-medium text-gray-900">{formatCurrency(item.amount)}</MoneyCell>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t border-gray-200 bg-gray-50">
          <tr>
            <th scope="row" colSpan={4} className={`${TD} pl-5 text-left font-semibold text-gray-900`}>Total</th>
            <MoneyCell className="font-semibold text-gray-900">{formatCurrency(expense.totalAmount)}</MoneyCell>
          </tr>
        </tfoot>
      </table>
    </div>
  </Card>
);

const MoneyUsed = ({ sources }) => (
  <Card title="Money used">
    <ul className="divide-y divide-gray-100 text-sm">
      {sources.map(({ _id, incomeTransactionId: income, amount }) => (
        <li key={_id} className="py-3 first:pt-0 last:pb-0 flex justify-between gap-3">
          {income ? <Link to={`/income/${income._id}`} className={LINK}>{getPayer(income)}</Link> : <span className="text-gray-500">Income since deleted</span>}
          <span className="font-semibold text-gray-900 whitespace-nowrap">{formatCurrency(amount)}</span>
        </li>
      ))}
    </ul>
  </Card>
);

const ExpenseDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [open, setOpen] = useState(null); // 'pay', 'undo' or 'delete'
  const [isBusy, setIsBusy] = useState(false);
  const { data: expense, failed, reload } = useSection(useCallback(async () => (await expenseAPI.getOne(id)).data.data, [id]));
  const goBack = () => navigate('/expenses');
  const close = () => setOpen(null);

  if (failed) return <NotFound title="This expense could not be opened" to="/expenses" linkText="Back to expenses" />;
  if (expense?._id !== id) return <ProfileOutline title="Expense" onBack={goBack} />;

  const run = async (request, message) => {
    setIsBusy(true);
    try {
      await request();
      toast.success(message);
      close();
      reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
    setIsBusy(false);
  };
  const handleDelete = async () => {
    setIsBusy(true);
    try {
      await expenseAPI.remove(id);
      toast.success('Expense deleted');
      navigate('/expenses', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsBusy(false);
    }
  };
  const button = (label, onClick, style = SECONDARY) => <button type="button" onClick={onClick} disabled={isBusy} className={style}>{label}</button>;
  const { status } = expense;

  return (
    <div className={PAGE}>
      <PageHeader
        title={expense.vendor} onBack={goBack}
        note={<span className="flex flex-wrap items-center gap-2">{expense.description}<Badge {...getExpenseStatus(status)} /></span>}
      >
        <PrintButton />
        {status !== 'paid' && button(<><Trash2 className="w-4 h-4 mr-2" />Delete</>, () => setOpen('delete'))}
        {['draft', 'pending'].includes(status) && <Link to={`/expenses/edit/${id}`} className={`${SECONDARY} no-print`}><Edit className="w-4 h-4 mr-2" />Edit</Link>}
        {['pending', 'approved'].includes(status) && button('Send back to draft', () => run(() => expenseAPI.sendBack(id), 'Sent back to draft'))}
        {status === 'draft' && button('Send for approval', () => run(() => expenseAPI.submit(id), 'Sent for approval'), PRIMARY)}
        {status === 'pending' && button('Approve', () => run(() => expenseAPI.approve(id), 'Expense approved'), PRIMARY)}
        {status === 'approved' && button('Mark as paid', () => setOpen('pay'), PRIMARY)}
        {status === 'paid' && button('Undo payment', () => setOpen('undo'))}
      </PageHeader>

      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 space-y-5 min-w-0">
          <Card title="Details">
            <Facts
              items={[
                ['Number', expense.expenseNumber],
                ['Total', formatCurrency(expense.totalAmount)],
                ['Date', nameDay(expense.expenseDate)],
                ['Paid on', expense.paymentDate ? nameDay(expense.paymentDate) : 'Not paid yet'],
                ['Paid by', getMethod(expense.paymentMethod)],
                ...(expense.notes ? [['Notes', expense.notes]] : [])
              ]}
            />
          </Card>
          <Items expense={expense} />
        </div>
        <div className="space-y-5 min-w-0">
          <Card title="Progress"><Progress expense={expense} /></Card>
          {expense.fundingSources.length > 0 && <MoneyUsed sources={expense.fundingSources} />}
        </div>
      </div>

      {open === 'pay' && (
        <PayExpenseDialog expense={expense} isBusy={isBusy} onClose={close} onPay={payment => run(() => expenseAPI.pay(id, payment), 'Marked as paid')} />
      )}
      {open === 'undo' && (
        <Dialog
          title="Undo payment" onClose={close}
          footer={(
            <>
              {button('Cancel', close)}
              {button(isBusy ? 'Saving…' : 'Undo payment', () => run(() => expenseAPI.undoPayment(id), 'Payment undone'), DANGER)}
            </>
          )}
        >
          <p className="text-sm text-gray-700">It goes back to approved, not paid{expense.fundingSources.length ? ', and the income it used is free again' : ''}.</p>
        </Dialog>
      )}
      {open === 'delete' && (
        <ConfirmDelete title="Delete expense" isBusy={isBusy} onCancel={close} onConfirm={handleDelete}>
          <p>Delete {formatCurrency(expense.totalAmount)} to <strong>{expense.vendor}</strong>? This cannot be undone.</p>
        </ConfirmDelete>
      )}
    </div>
  );
};

export default ExpenseDetails;
