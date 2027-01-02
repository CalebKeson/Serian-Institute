// src/pages/Directors/AddDirector.jsx

import React from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/Fees/FeesKit';
import DirectorForm from '../../components/Money/DirectorForm';
import { directorAPI } from '../../services/directorAPI';
import { PAGE } from '../../utils/feesStyles';

const AddDirector = () => {
  const navigate = useNavigate();
  const goBack = () => navigate('/directors');
  const save = async (director) => {
    const { data } = await directorAPI.create(director);
    toast.success('Director added');
    navigate(`/directors/${data.data._id}`, { replace: true });
  };

  return (
    <div className={PAGE}>
      <PageHeader title="Add director" onBack={goBack} />
      <DirectorForm onSave={save} onCancel={goBack} />
    </div>
  );
};

export default AddDirector;
