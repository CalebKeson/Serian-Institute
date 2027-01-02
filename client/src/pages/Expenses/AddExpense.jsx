// src/pages/Expenses/AddExpense.jsx

import React from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/Fees/FeesKit';
import ExpenseForm from '../../components/Money/ExpenseForm';
import { expenseAPI } from '../../services/expenseAPI';
import { PAGE } from '../../utils/feesStyles';

const AddExpense = () => {
  const navigate = useNavigate();
  const goBack = () => navigate('/expenses');
  const save = async (expense) => {
    const { data } = await expenseAPI.create(expense);
    toast.success(expense.status === 'draft' ? 'Draft saved' : expense.status === 'pending' ? 'Sent for approval' : 'Expense recorded');
    navigate(`/expenses/${data.data._id}`, { replace: true });
  };

  return (
    <div className={PAGE}>
      <PageHeader title="Record expense" onBack={goBack} />
      <ExpenseForm onSave={save} onCancel={goBack} />
    </div>
  );
};

export default AddExpense;
