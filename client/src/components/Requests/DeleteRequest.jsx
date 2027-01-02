// src/components/Requests/DeleteRequest.jsx

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/courseListAPI';
import { requestAPI } from '../../services/requestAPI';
import { useRequestStore } from '../../stores/requestStore';
import { ConfirmDelete } from '../Common/PageKit';

const DeleteRequest = ({ request, onClose, onDeleted }) => {
  const [isBusy, setIsBusy] = useState(false);
  const noun = request.isOnlineEnquiry ? 'enquiry' : 'request';

  const remove = async () => {
    setIsBusy(true);
    try {
      await requestAPI.remove(request._id);
      toast.success(`The ${noun} was deleted`);
      useRequestStore.getState().fetchTodayCount();
      onDeleted();
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsBusy(false);
    }
  };

  return (
    <ConfirmDelete title={`Delete ${noun}`} isBusy={isBusy} onCancel={onClose} onConfirm={remove}>
      <p>Delete the {noun} from <strong>{request.visitorName}</strong>, with its notes? This cannot be undone.</p>
    </ConfirmDelete>
  );
};

export default DeleteRequest;
