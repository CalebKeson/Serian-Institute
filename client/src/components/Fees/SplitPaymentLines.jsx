// The shares of one payment that covers more than one student or course
import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { enrollmentAPI } from '../../services/enrollmentAPI';
import { formatCurrency } from '../../utils/feeFormatter';
import { amountLeftToShare, newSplitLine } from '../../utils/splitPayment';
import { getAdmissionNumber } from '../../utils/admissionNumber';
import { NO_PAYMENT_NOTE, canRecordPayment } from '../../utils/payments';
import { INPUT, SELECT } from '../../utils/feesStyles';


const SplitPaymentLines = ({
  total,
  students,
  mainStudent,
  mainCourse,
  firstAmount,
  onFirstAmountChange,
  lines,
  onChange,
  error
}) => {
  // Each student's courses, loaded the first time they are picked
  const [coursesByStudent, setCoursesByStudent] = useState({});

  const wanted = lines.map(l => l.studentId).filter(Boolean).join(',');
  useEffect(() => {
    let current = true;
    const missing = [...new Set(wanted.split(',').filter(Boolean))].filter(id => !coursesByStudent[id]);
    missing.forEach(async (id) => {
      const result = await enrollmentAPI.getStudentEnrollments(id, 'all');
      if (current) {
        setCoursesByStudent(prev => ({
          ...prev,
          [id]: (result.data || []).map(e => e.course).filter(Boolean)
        }));
      }
    });
    return () => { current = false; };
  }, [wanted]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (key, change) =>
    onChange(lines.map(l => (l.key === key ? { ...l, ...change } : l)));

  const isTaken = (line, courseId) =>
    (line.studentId === mainStudent._id && courseId === mainCourse._id) ||
    lines.some(l => l.key !== line.key && l.studentId === line.studentId && l.courseId === courseId);

  const left = amountLeftToShare(total, firstAmount, lines);

  return (
    <div className="border border-gray-200 rounded-xl p-4 bg-gray-50 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_9rem_2.25rem] gap-3 md:items-center">
        <p className="text-sm font-medium text-gray-900 truncate">{mainStudent.user?.name}</p>
        <p className="text-sm text-gray-700 truncate" title={mainCourse.name}>{mainCourse.name}</p>
        <input
          type="number"
          min="0"
          aria-label={`Share for ${mainStudent.user?.name}, ${mainCourse.name}`}
          placeholder="Amount"
          value={firstAmount}
          onChange={(e) => onFirstAmountChange(e.target.value)}
          className={INPUT}
        />
      </div>

      {lines.map((line, i) => {
        const courses = coursesByStudent[line.studentId];
        return (
          <div
            key={line.key}
            className="grid grid-cols-1 md:grid-cols-[1fr_1fr_9rem_2.25rem] gap-3 md:items-center pt-3 border-t border-gray-200"
          >
            <select
              aria-label={`Student for share ${i + 2}`}
              value={line.studentId}
              onChange={(e) => update(line.key, { studentId: e.target.value, courseId: '' })}
              className={`${SELECT} w-full`}
            >
              <option value="">Choose student</option>
              {students.map(s => {
                const isBlocked = !canRecordPayment(s.status, s.feeBalance);
                return (
                  <option key={s._id} value={s._id} disabled={isBlocked}>
                    {s.user?.name} ({isBlocked ? NO_PAYMENT_NOTE : getAdmissionNumber(s)})
                  </option>
                );
              })}
            </select>

            <select
              aria-label={`Course for share ${i + 2}`}
              value={line.courseId}
              disabled={!courses?.length}
              onChange={(e) => update(line.key, { courseId: e.target.value })}
              className={`${SELECT} w-full disabled:bg-gray-100 disabled:text-gray-500`}
            >
              <option value="">
                {courses && !courses.length ? 'Not enrolled in any course' : 'Choose course'}
              </option>
              {(courses || []).filter(c => !isTaken(line, c._id)).map(c => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.intakeMonth} {c.intakeYear})
                </option>
              ))}
            </select>

            <input
              type="number"
              min="0"
              aria-label={`Amount for share ${i + 2}`}
              placeholder="Amount"
              value={line.amount}
              onChange={(e) => update(line.key, { amount: e.target.value })}
              className={INPUT}
            />

            <button
              type="button"
              onClick={() => onChange(lines.filter(l => l.key !== line.key))}
              aria-label={`Remove share ${i + 2}`}
              title="Remove"
              className="p-2 text-gray-400 hover:text-red-600 rounded-lg justify-self-start"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      })}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-200">
        <button
          type="button"
          onClick={() => onChange([...lines, newSplitLine()])}
          className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          <Plus className="w-4 h-4 mr-1" />
          Add another share
        </button>
        <p className={`text-sm font-medium ${left === 0 ? 'text-emerald-700' : 'text-orange-700'}`}>
          {left === 0 && `All of ${formatCurrency(Number(total) || 0)} is shared out`}
          {left > 0 && `${formatCurrency(left)} still to share`}
          {left < 0 && `${formatCurrency(-left)} more than was paid`}
        </p>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
};

export default SplitPaymentLines;
