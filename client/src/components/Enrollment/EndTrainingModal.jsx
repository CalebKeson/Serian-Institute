// src/components/Enrollment/EndTrainingModal.jsx
import React, { useState } from 'react';
import { X } from 'lucide-react';
import { OLD_RECORD_NOTE, OUTCOMES, isPastRecord, toDateField, today } from '../../utils/pastRecords';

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
    <div className="fixed inset-0 z-50 bg-gray-900/50 overflow-y-auto p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="end-training-title"
        className="mx-auto my-6 w-full max-w-md bg-white rounded-xl shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-gray-200">
          <div className="min-w-0">
            <h2 id="end-training-title" className="text-lg font-semibold text-gray-900">
              {isCorrecting ? 'Change date' : label}
            </h2>
            <p className="text-sm text-gray-600 truncate">{enrollment.student?.user?.name}</p>
            <p className="text-xs text-gray-500">{enrollment.admissionNumber}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 -mr-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5">
          <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 mb-2">
            {dateLabel}
          </label>
          <input
            type="date"
            id="endDate"
            value={endDate}
            min={joined}
            max={today()}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
          />
          {endDate && !isValid && (
            <p className="mt-1 text-xs text-red-600">
              Choose a day between when they enrolled ({new Date(enrollment.enrollmentDate).toLocaleDateString('en-GB')}) and today.
            </p>
          )}
          {isValid && !isCorrecting && isPastRecord(endDate) && (
            <p className="mt-1 text-xs text-gray-500">{OLD_RECORD_NOTE}</p>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!isValid || saving}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EndTrainingModal;
