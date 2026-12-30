// src/components/Enrollment/AddStudentModal.jsx
import React, { useState } from 'react';
import { X, Search, UserPlus, Hash, Users } from 'lucide-react';
import { getAdmissionNumber } from '../../utils/admissionNumber';
import { formatCurrency, isAgreedFeeReady } from '../../utils/feeFormatter';
import { OLD_RECORD_NOTE, OUTCOMES, hasIntakePassed, isPastRecord, today } from '../../utils/pastRecords';
import AgreedFeeFields from '../Fees/AgreedFeeFields';

const fieldClass = 'w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500';

const StudentLine = ({ student }) => (
  <div className="flex items-center min-w-0">
    <div className="h-9 w-9 shrink-0 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-semibold">
      {student.user?.name?.charAt(0).toUpperCase() || '?'}
    </div>
    <div className="ml-3 min-w-0 text-left">
      <p className="text-sm font-medium text-gray-900 truncate">{student.user?.name}</p>
      <p className="text-xs text-gray-500 truncate">
        {[getAdmissionNumber(student), student.phone, student.user?.email].filter(Boolean).join(' • ')}
      </p>
    </div>
  </div>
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
    <div className="fixed inset-0 z-50 bg-gray-900/50 overflow-y-auto p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-student-title"
        className="mx-auto my-6 w-full max-w-xl bg-white rounded-xl shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-gray-200">
          <div className="min-w-0">
            <h2 id="add-student-title" className="text-lg font-semibold text-gray-900">Add student to course</h2>
            <p className="text-sm text-gray-600 truncate">{course.name}</p>
            <p className="mt-1 text-xs text-gray-500 flex items-center">
              <Users className="w-3.5 h-3.5 mr-1" />
              {course.enrolledCount} of {course.maxStudents} places taken
            </p>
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

        <div className="px-6 py-5 space-y-5">
          {selectedStudent ? (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Student</p>
              <div className="flex items-center justify-between gap-3 border border-purple-200 bg-purple-50 rounded-lg p-3">
                <StudentLine student={selectedStudent} />
                <button
                  type="button"
                  onClick={handleChangeStudent}
                  className="shrink-0 text-sm font-medium text-purple-700 hover:text-purple-900"
                >
                  Change
                </button>
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="studentSearch" className="block text-sm font-medium text-gray-700 mb-2">
                Search for the student
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="studentSearch"
                  type="text"
                  autoFocus
                  autoComplete="off"
                  placeholder="Name, phone, email or admission number"
                  value={searchTerm}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="block w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>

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
                        className="block w-full p-3 hover:bg-purple-50 focus:outline-none focus:bg-purple-50"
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
                <label htmlFor="enrollmentDate" className="block text-sm font-medium text-gray-700 mb-2">
                  Enrollment date
                </label>
                <input
                  type="date"
                  id="enrollmentDate"
                  value={enrollmentDate}
                  max={today()}
                  onChange={(e) => setEnrollmentDate(e.target.value)}
                  className={fieldClass}
                />
                <p className="mt-1 text-xs text-gray-500">
                  {isPastRecord(enrollmentDate)
                    ? OLD_RECORD_NOTE
                    : 'For someone who joined earlier, choose the day they joined.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="outcome" className="block text-sm font-medium text-gray-700 mb-2">
                    Training
                  </label>
                  <select
                    id="outcome"
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value)}
                    className={`${fieldClass} bg-white`}
                  >
                    {!isCourseOver && <option value="training">Still training</option>}
                    {Object.entries(OUTCOMES).map(([value, { label }]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
                {isOver && (
                  <div>
                    <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 mb-2">
                      {OUTCOMES[outcome].dateLabel}
                    </label>
                    <input
                      type="date"
                      id="endDate"
                      value={endDate}
                      min={enrollmentDate}
                      max={today()}
                      onChange={(e) => setEndDate(e.target.value)}
                      className={fieldClass}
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
                      className="mr-2 h-4 w-4 accent-purple-600"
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
                <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
                  Notes (optional)
                </label>
                <textarea
                  id="notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>

              <div className="flex items-start bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs text-gray-600">
                <Hash className="w-4 h-4 text-purple-600 mt-0.5 mr-2 shrink-0" />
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
            onClick={handleEnroll}
            disabled={
              !selectedStudent || !isDateValid || !isEndDateValid || isFull || loading ||
              (hasAgreedFee && !isAgreedFeeReady(agreedFee, feeReason))
            }
            className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            {loading ? 'Enrolling…' : 'Enroll student'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddStudentModal;
