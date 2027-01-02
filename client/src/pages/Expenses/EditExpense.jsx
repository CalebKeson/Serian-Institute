// src/pages/Expenses/EditExpense.jsx

import React, { useCallback } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import toast from 'react-hot-toast';
import { FormOutline, NotFound } from '../../components/Common/PageKit';
import { PageHeader } from '../../components/Fees/FeesKit';
import ExpenseForm from '../../components/Money/ExpenseForm';
import { expenseAPI } from '../../services/expenseAPI';
import { PAGE } from '../../utils/feesStyles';
import { useSection } from '../../utils/useSection';

const EditExpense = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: expense, failed } = useSection(useCallback(async () => (await expenseAPI.getOne(id)).data.data, [id]));
  const goBack = () => navigate(`/expenses/${id}`, { replace: true });
  const save = async (changes) => {
    await expenseAPI.update(id, changes);
    toast.success('Expense saved');
    goBack();
  };

  if (failed) return <NotFound title="This expense could not be opened" to="/expenses" linkText="Back to expenses" />;
  // Once approved it is sent back to draft first, from its own page
  if (expense && !['draft', 'pending'].includes(expense.status)) return <Navigate to={`/expenses/${id}`} replace />;
  return (
    <div className={PAGE}>
      <PageHeader title="Edit expense" note={expense?.expenseNumber} onBack={goBack} />
      {expense ? <ExpenseForm expense={expense} onSave={save} onCancel={goBack} /> : <FormOutline sections={[4, 4]} />}
    </div>
  );
};

export default EditExpense;
