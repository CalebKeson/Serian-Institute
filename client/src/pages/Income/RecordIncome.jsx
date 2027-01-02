// src/pages/Income/RecordIncome.jsx
// Opened with ?director=<id> from a director's page, that director is already chosen.

import React from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/Fees/FeesKit';
import IncomeForm from '../../components/Money/IncomeForm';
import { incomeAPI } from '../../services/incomeAPI';
import { PAGE } from '../../utils/feesStyles';

const RecordIncome = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const directorId = params.get('director');
  const back = directorId ? `/directors/${directorId}` : '/income';
  const save = async (income) => {
    const { data } = await incomeAPI.create(income);
    toast.success('Income recorded');
    navigate(directorId ? back : `/income/${data.data._id}`, { replace: true });
  };

  return (
    <div className={PAGE}>
      <PageHeader title="Record income" onBack={() => navigate(back)} />
      <IncomeForm directorId={directorId} onSave={save} onCancel={() => navigate(back)} />
    </div>
  );
};

export default RecordIncome;
