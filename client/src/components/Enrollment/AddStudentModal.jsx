// src/components/Enrollment/AddStudentModal.jsx
import React, { useState } from 'react';
import { Hash, UserPlus } from 'lucide-react';
import { getAdmissionNumber } from '../../utils/admissionNumber';
import { formatCurrency, isAgreedFeeReady } from '../../utils/feeFormatter';
import { OLD_RECORD_NOTE, OUTCOMES, hasIntakePassed, isPastRecord, today } from '../../utils/pastRecords';
import { INPUT, LABEL, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { Dialog } from '../Common/PageKit';
import { Person, SearchBox } from '../Fees/FeesKit';
import AgreedFeeFields from '../Fees/AgreedFeeFields';

const StudentLine = ({ student }) => (
  <Person
    name={student.user?.name}
    note={[getAdmissionNumber(student), student.phone, student.user?.email].filter(Boolean).join(' · ')}
  />
);

const AddStudentModal = ({
  course,
  availableStudents,
  searchTerm,
  searching,
  onSearchChange,
  onEnrollStudent,
  onClose,
  loading
}) => {
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [notes, setNotes] = useState('');
  // For an earlier intake the date has to be chosen, as its year goes in the admission number
  const isEarlierIntake = hasIntakePassed(course);
  const [enrollmentDate, setEnrollmentDate] = useState(isEarlierIntake ? '' : today);
  // 'training', or how their time on the course ended
  const isCourseOver = course.status === 'completed';
  const [outcome, setOutcome] = useState(isCourseOver ? 'completed' : 'training');
  const [endDate, setEndDate] = useState('');
  const [hasAgreedFee, setHasAgreedFee] = useState(false);
  const [agreedFee, setAgreedFee] = useState('');
  const [feeReason, setFeeReason] = useState('');

  // The number carries the year they enrolled, not the year they were entered
  const year = enrollmentDate.slice(0, 4) || course.intakeYear;
  const isOver = outcome !== 'training';
  const isFull = !isOver && course.enrolledCount >= course.maxStudents;
  const isDateValid = enrollmentDate && enrollmentDate <= today();
  const isEndDateValid = !isOver || (endDate && endDate >= enrollmentDate && endDate <= today());
  const hasSearch = searchTerm.trim().length > 0;

  const handleEnroll = () => {
    onEnrollStudent(selectedStudent._id, notes, {
      // Enrolling today keeps the exact time, so only another date is sent
      ...(enrollmentDate !== today() && { enrollmentDate }),
      ...(isOver && { ...OUTCOMES[outcome].data, endDate }),
      ...(hasAgreedFee && { agreedFee: Number(agreedFee), feeReason })
    });
  };

  const handleChangeStudent = () => {
    setSelectedStudent(null);
    // What was entered belongs to one student, so it must not carry over
    setEndDate('');
    setHasAgreedFee(false);
    setAgreedFee('');
    setFeeReason('');
    onSearchChange('');
  };

  return (
    <Dialog
      title="Add student to course" width="max-w-xl" onClose={onClose}
      note={`${course.name} · ${course.enrolledCount} of ${course.maxStudents} places taken`}
      footer={(
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button
            type="button" onClick={handleEnroll} className={PRIMARY}
            disabled={
              !selectedStudent || !isDateValid || !isEndDateValid || isFull || loading ||
              (hasAgreedFee && !isAgreedFeeReady(agreedFee, feeReason))
            }
          >
            <UserPlus className="w-4 h-4 mr-2" />
            {loading ? 'Enrolling…' : 'Enroll student'}
          </button>
        </>
      )}
    >
        <div className="space-y-5">
          {selectedStudent ? (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Student</p>
              <div className="flex items-center justify-between gap-3 border border-blue-200 bg-blue-50 rounded-lg p-3">
                <StudentLine student={selectedStudent} />
                <button
                  type="button"
                  onClick={handleChangeStudent}
                  className="shrink-0 text-sm font-medium text-blue-700 hover:text-blue-900"
                >
                  Change
                </button>
              </div>
            </div>
          ) : (
            <div>
              <p className={LABEL}>Search for the student</p>
              <SearchBox value={searchTerm} onChange={onSearchChange} placeholder="Name, phone, email or admission number" autoFocus autoComplete="off" />

              {hasSearch && (
                <div className="mt-2 max-h-64 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100">
                  {searching ? (
                    [0, 1].map((row) => (
                      <div key={row} className="flex items-center p-3 animate-pulse">
                        <div className="h-9 w-9 bg-gray-200 rounded-full" />
                        <div className="ml-3 flex-1 space-y-2">
                          <div className="h-3 w-1/3 bg-gray-200 rounded" />
                          <div className="h-3 w-1/2 bg-gray-100 rounded" />
                        </div>
                      </div>
                    ))
                  ) : availableStudents.length === 0 ? (
                    <p className="p-4 text-sm text-gray-500">
                      No student matches "{searchTerm.trim()}". They may already be in this course.
                    </p>
                  ) : (
                    availableStudents.map((student) => (
                      <button
                        key={student._id}
                        type="button"
                        onClick={() => setSelectedStudent(student)}
                        className="block w-full p-3 hover:bg-blue-50 text-left focus:outline-none focus:bg-blue-50"
                      >
                        <StudentLine student={student} />
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {selectedStudent && (
            <>
              <div>
                <label htmlFor="enrollmentDate" className={LABEL}>
                  Enrollment date
                </label>
                <input
                  type="date"
                  id="enrollmentDate"
                  value={enrollmentDate}
                  max={today()}
                  onChange={(e) => setEnrollmentDate(e.target.value)}
                  className={INPUT}
                />
                <p className="mt-1 text-xs text-gray-500">
                  {isPastRecord(enrollmentDate)
                    ? OLD_RECORD_NOTE
                    : 'For someone who joined earlier, choose the day they joined.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="outcome" className={LABEL}>
                    Training
                  </label>
                  <select
                    id="outcome"
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value)}
                    className={INPUT}
                  >
                    {!isCourseOver && <option value="training">Still training</option>}
                    {Object.entries(OUTCOMES).map(([value, { label }]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
                {isOver && (
                  <div>
                    <label htmlFor="endDate" className={LABEL}>
                      {OUTCOMES[outcome].dateLabel}
                    </label>
                    <input
                      type="date"
                      id="endDate"
                      value={endDate}
                      min={enrollmentDate}
                      max={today()}
                      onChange={(e) => setEndDate(e.target.value)}
                      className={INPUT}
                    />
                  </div>
                )}
                {isOver && endDate && !isEndDateValid && (
                  <p className="sm:col-span-2 -mt-2 text-xs text-red-600">
                    Choose a day between the enrollment date and today.
                  </p>
                )}
                {isFull && (
                  <p className="sm:col-span-2 -mt-2 text-xs text-red-600">
                    This course is full, so only someone whose training is over can be added.
                  </p>
                )}
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Course fee</p>
                <div className="border border-gray-200 rounded-lg p-3">
                  <p className={`text-sm ${hasAgreedFee ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                    {formatCurrency(course.price || 0)}
                  </p>
                  <label className="mt-2 flex items-center text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={hasAgreedFee}
                      onChange={(e) => setHasAgreedFee(e.target.checked)}
                      className="mr-2 h-4 w-4 accent-blue-600"
                    />
                    This student pays a different fee
                  </label>
                  {hasAgreedFee && (
                    <div className="mt-4">
                      <AgreedFeeFields
                        fee={agreedFee}
                        reason={feeReason}
                        normalFee={course.price || 0}
                        onFeeChange={setAgreedFee}
                        onReasonChange={setFeeReason}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="notes" className={LABEL}>
                  Notes (optional)
                </label>
                <textarea
                  id="notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={`${INPUT} !h-auto py-2`}
                />
              </div>

              <div className="flex items-start bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs text-gray-600">
                <Hash className="w-4 h-4 text-blue-600 mt-0.5 mr-2 shrink-0" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-900">About admission numbers</p>
                  <p>
                    The system gives the number when you enroll the student, such
                    as <strong className="font-mono">SBTC/{course.courseCode}/001/{year}</strong>: the
                    college, the course code, the student's place in the count, and the year of the
                    enrollment date.
                  </p>
                  <p>
                    All {course.courseCode} intakes and levels share one count, which starts again each
                    year. Numbers follow the order you enroll, so add past students starting with the
                    earliest. A number is never reused.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

    </Dialog>
  );
};

export default AddStudentModal;
