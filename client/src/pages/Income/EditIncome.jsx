// src/pages/Income/EditIncome.jsx

import React, { useCallback } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import toast from 'react-hot-toast';
import { FormOutline, NotFound } from '../../components/Common/PageKit';
import { PageHeader } from '../../components/Fees/FeesKit';
import IncomeForm from '../../components/Money/IncomeForm';
import { incomeAPI } from '../../services/incomeAPI';
import { PAGE } from '../../utils/feesStyles';
import { getSource } from '../../utils/money';
import { useSection } from '../../utils/useSection';

const EditIncome = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: income, failed } = useSection(useCallback(async () => (await incomeAPI.getOne(id)).data.data, [id]));
  const goBack = () => navigate(`/income/${id}`, { replace: true });
  const save = async (changes) => {
    await incomeAPI.update(id, changes);
    toast.success('Income saved');
    goBack();
  };

  if (failed) return <NotFound title="This income could not be opened" to="/income" linkText="Back to income" />;
  // Its page says why it cannot be changed
  if (income && (income.sourceType === 'fees' || income.allocatedAmount > 0)) return <Navigate to={`/income/${id}`} replace />;
  return (
    <div className={PAGE}>
      <PageHeader title="Edit income" note={income && `${income.transactionNumber} · ${getSource(income.sourceType)}`} onBack={goBack} />
      {income ? <IncomeForm income={income} onSave={save} onCancel={goBack} /> : <FormOutline sections={[2, 6]} />}
    </div>
  );
};

export default EditIncome;
