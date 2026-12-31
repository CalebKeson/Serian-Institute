// src/components/Attendance/AttendanceDialog.jsx
// Marks one student for one day, with the arrival time, the reason or a note.

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { attendanceAPI } from '../../services/attendanceAPI';
import { getErrorMessage } from '../../services/courseListAPI';
import { CHOICES, getLateness } from '../../utils/attendance';
import { LONG_DAY, nameDay, nameTime } from '../../utils/days';
import { INPUT, LABEL, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { Dialog, TextField } from '../Common/PageKit';

const REASONS = ['Medical appointment', 'Family emergency', 'Transport problems', 'Personal reasons', 'Religious observance'];
const OTHER = 'other';

/** `record` is the student's mark, whose _id is empty if they have none yet */
const AttendanceDialog = ({ record, status: firstStatus, date, courseId, classStart, onClose, onSaved }) => {
  const saved = record.excusedReason || '';
  const known = REASONS.find(reason => reason.toLowerCase() === saved.toLowerCase());
  const [status, setStatus] = useState(firstStatus || record.status || 'present');
  const [time, setTime] = useState(record.checkInTime || '');
  const [reason, setReason] = useState(saved && !known ? OTHER : known || '');
  const [ownReason, setOwnReason] = useState(known ? '' : saved);
  const [notes, setNotes] = useState(record.notes || '');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const change = (set) => ({ target }) => {
    set(target.value);
    setError('');
  };
  const choose = (key) => {
    setStatus(key);
    setError('');
  };

  const save = async (event) => {
    event.preventDefault();
    const excusedReason = reason === OTHER ? ownReason.trim() : reason;
    if (status === 'late' && !time) return setError('Enter the time they arrived.');
    if (status === 'late' && classStart && time < classStart) return setError(`The class starts at ${nameTime(classStart)}.`);
    if (status === 'excused' && !excusedReason) return setError('Give the reason.');

    const details = {
      date, status, notes: notes.trim(),
      ...(status === 'late' && { checkInTime: time }),
      ...(status === 'excused' && { excusedReason })
    };
    setIsSaving(true);
    try {
      await (record._id ? attendanceAPI.updateMark(record._id, details) : attendanceAPI.mark(record.student._id, courseId, details));
      toast.success('Attendance saved');
      onSaved();
    } catch (failure) {
      toast.error(getErrorMessage(failure));
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      title={record.student.user?.name || 'Student'} note={nameDay(date, LONG_DAY)} onClose={onClose}
      footer={(
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button type="submit" form="attendance-form" disabled={isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Save'}</button>
        </>
      )}
    >
      <form id="attendance-form" onSubmit={save} noValidate className="space-y-4">
        <div role="group" aria-label="Attendance" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CHOICES.map(choice => {
            const Icon = choice.icon;
            const isChosen = status === choice.key;
            return (
              <button
                key={choice.key} type="button" aria-pressed={isChosen} onClick={() => choose(choice.key)}
                className={`h-10 rounded-lg border text-sm font-medium inline-flex items-center justify-center gap-1.5 ${
                  isChosen ? `${choice.badge} border-current` : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}`}
              >
                <Icon className="w-4 h-4" />{choice.label}
              </button>
            );
          })}
        </div>
        {status === 'late' && (
          <TextField
            name="checkInTime" type="time" label="Time they arrived" value={time} onChange={change(setTime)} error={error}
            hint={getLateness(time, classStart) || (classStart ? `The class starts at ${nameTime(classStart)}` : '')}
          />
        )}
        {status === 'excused' && (
          <>
            <TextField
              name="reason" label="Reason" value={reason} onChange={change(setReason)} error={reason === OTHER ? '' : error}
              options={[['', 'Choose a reason'], ...REASONS.map(text => [text, text]), [OTHER, 'Another reason']]}
            />
            {reason === OTHER && (
              <TextField name="ownReason" label="What was it?" value={ownReason} onChange={change(setOwnReason)} maxLength={200} error={error} />
            )}
          </>
        )}
        <div>
          <label htmlFor="notes" className={LABEL}>Note (optional)</label>
          <textarea id="notes" rows={3} maxLength={500} value={notes} onChange={change(setNotes)} className={`${INPUT} !h-auto py-2`} />
        </div>
      </form>
    </Dialog>
  );
};

export default AttendanceDialog;
