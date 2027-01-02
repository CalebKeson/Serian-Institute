// src/pages/Directors/EditDirector.jsx

import React, { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router';
import toast from 'react-hot-toast';
import { FormOutline, NotFound } from '../../components/Common/PageKit';
import { PageHeader } from '../../components/Fees/FeesKit';
import DirectorForm from '../../components/Money/DirectorForm';
import { directorAPI } from '../../services/directorAPI';
import { PAGE } from '../../utils/feesStyles';
import { useSection } from '../../utils/useSection';

const EditDirector = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: director, failed } = useSection(useCallback(async () => (await directorAPI.getOne(id)).data.data, [id]));
  const goBack = () => navigate(`/directors/${id}`, { replace: true });
  const save = async (changes) => {
    await directorAPI.update(id, changes);
    toast.success('Director saved');
    goBack();
  };

  if (failed) return <NotFound title="This director could not be opened" to="/directors" linkText="Back to directors" />;
  return (
    <div className={PAGE}>
      <PageHeader title="Edit director" note={director?.name} onBack={goBack} />
      {director ? <DirectorForm director={director} onSave={save} onCancel={goBack} /> : <FormOutline sections={[6, 4]} />}
    </div>
  );
};

export default EditDirector;
