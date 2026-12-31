// src/components/Enrollment/EndTrainingModal.jsx
import React, { useState } from 'react';
import { INPUT, LABEL, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { OLD_RECORD_NOTE, OUTCOMES, isPastRecord, toDateField, today } from '../../utils/pastRecords';
import { Dialog } from '../Common/PageKit';

// Asks for the day a student completed, stopped or was terminated.
// Opened again for training that is already over, it corrects that date.
const EndTrainingModal = ({ enrollment, outcome, onSave, onClose }) => {
  const { label, dateLabel, data } = OUTCOMES[outcome];
  const joined = toDateField(enrollment.enrollmentDate);
  const isCorrecting = enrollment.status !== 'enrolled';
  const [endDate, setEndDate] = useState(
    toDateField(enrollment.completedDate || enrollment.droppedDate) || today()
  );
  const [saving, setSaving] = useState(false);

  const isValid = endDate && endDate >= joined && endDate <= today();

  const handleSave = async () => {
    setSaving(true);
    await onSave(enrollment._id, { ...data, endDate });
    setSaving(false);
  };

  return (
    <Dialog
      title={isCorrecting ? 'Change date' : label} onClose={onClose}
      note={[enrollment.student?.user?.name, enrollment.admissionNumber].filter(Boolean).join(' · ')}
      footer={(
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button type="button" onClick={handleSave} disabled={!isValid || saving} className={PRIMARY}>{saving ? 'Saving…' : 'Save'}</button>
        </>
      )}
    >
      <label htmlFor="endDate" className={LABEL}>{dateLabel}</label>
      <input type="date" id="endDate" value={endDate} min={joined} max={today()} onChange={e => setEndDate(e.target.value)} className={INPUT} />
      {endDate && !isValid && (
        <p className="mt-1 text-sm text-red-600">
          Choose a day between when they enrolled ({new Date(enrollment.enrollmentDate).toLocaleDateString('en-GB')}) and today.
        </p>
      )}
      {isValid && !isCorrecting && isPastRecord(endDate) && <p className="mt-1 text-sm text-gray-500">{OLD_RECORD_NOTE}</p>}
    </Dialog>
  );
};

export default EndTrainingModal;
