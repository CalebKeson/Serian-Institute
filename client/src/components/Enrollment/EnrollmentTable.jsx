// src/components/Enrollment/EnrollmentTable.jsx
// The students on one course (view "course"), or the courses of one student
// (view "student"). Whoever may change an enrollment gets a menu on each row.

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { CalendarDays, CheckCircle, MoreVertical, RefreshCw, UserMinus, Wallet, XCircle } from 'lucide-react';
import { getInstructorName } from '../../utils/courseInstructor';
import { getCourseTypeStyle } from '../../utils/courseTypes';
import { formatCurrency, getOwedLabel } from '../../utils/feeFormatter';
import { ICON_BUTTON, TABLE, TD, TH } from '../../utils/feesStyles';
import { formatDay } from '../../utils/formatDay';
import { getEnrollmentBadge } from '../../utils/statusBadges';
import { Badge } from '../Common/PageKit';
import { Person } from '../Fees/FeesKit';

const GRADE_COLORS = {
  A: 'bg-green-100 text-green-800',
  B: 'bg-blue-100 text-blue-800',
  C: 'bg-yellow-100 text-yellow-800',
  D: 'bg-orange-100 text-orange-800',
  F: 'bg-red-100 text-red-800'
};

const Fee = ({ status, price, normalPrice, feeReason, paid, balance, unpaidOnLeaving }) => {
  const note = unpaidOnLeaving > 0 ? `${formatCurrency(unpaidOnLeaving)} ${getOwedLabel(status)}`
    : balance > 0 ? `${formatCurrency(balance)} balance`
    : paid > price ? 'Overpaid'
    : paid === price ? 'Cleared' : null;
  return (
    <>
      <p className="text-gray-900">{formatCurrency(paid)} of {formatCurrency(price)}</p>
      {note && <p className={`text-xs ${balance > 0 ? 'text-orange-700' : 'text-gray-500'}`}>{note}</p>}
      {normalPrice !== undefined && (
        <p className="text-xs text-gray-500 max-w-44 truncate" title={`Normal fee ${formatCurrency(normalPrice)}. ${feeReason}`}>Agreed fee: {feeReason}</p>
      )}
    </>
  );
};

const Course = ({ course }) => {
  const { icon: Icon, badge } = getCourseTypeStyle(course?.courseType);
  return (
    <div className="flex items-center gap-3 min-w-56">
      <span className={`h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0 ${badge}`}><Icon className="w-4 h-4" /></span>
      <div className="min-w-0">
        {course?._id
          ? <Link to={`/courses/${course._id}`} className="font-medium text-gray-900 hover:text-blue-700 hover:underline">{course.name}</Link>
          : <p className="font-medium text-gray-900">Deleted course</p>}
        <p className="text-xs text-gray-500">
          {[course?.courseCode, course?.intakeMonth && `${course.intakeMonth} ${course.intakeYear}`, getInstructorName(course)].filter(Boolean).join(' · ')}
        </p>
      </div>
    </div>
  );
};

/** What can be done with one enrollment. Only an admin enrolls students or ends their training early. */
const getChoices = ({ enrollment, isAdmin, onEndTraining, onChangeFee, onUpdateEnrollment }) => {
  const { status, leftReason, fee } = enrollment;
  const isTraining = status === 'enrolled';
  const isOver = ['completed', 'dropped'].includes(status);
  const end = (outcome) => () => onEndTraining(enrollment, outcome);
  return [
    isTraining && { label: 'Mark as completed', icon: CheckCircle, color: 'text-green-600', run: end('completed') },
    isTraining && isAdmin && { label: 'Discontinued (student stopped)', icon: UserMinus, color: 'text-orange-600', run: end('discontinued') },
    isTraining && isAdmin && { label: 'Terminated (by the college)', icon: XCircle, color: 'text-red-600', run: end('terminated') },
    isAdmin && onChangeFee && fee && { label: 'Change fee', icon: Wallet, color: 'text-blue-600', run: () => onChangeFee(enrollment) },
    isAdmin && isOver && {
      label: 'Change date', icon: CalendarDays, color: 'text-gray-500',
      run: end(status === 'completed' ? 'completed' : leftReason || 'discontinued')
    },
    isAdmin && !isTraining && { label: 'Enroll again', icon: RefreshCw, color: 'text-blue-600', run: () => onUpdateEnrollment(enrollment._id, { status: 'enrolled' }) }
  ].filter(Boolean);
};

const EDGE = 8;

const Menu = ({ button, choices, onClose }) => {
  const box = useRef(null);
  const [place, setPlace] = useState({ top: 0, left: 0 });

  // Below the button, or above it near the bottom of the screen
  useLayoutEffect(() => {
    const { top, bottom, right } = button.getBoundingClientRect();
    const { offsetHeight: height, offsetWidth: width } = box.current;
    setPlace({
      top: bottom + height + EDGE > window.innerHeight ? Math.max(EDGE, top - height - 4) : bottom + 4,
      left: Math.max(EDGE, right - width)
    });
    box.current.querySelector('button')?.focus({ preventScroll: true });
  }, [button]);

  useEffect(() => {
    const onPress = (event) => !box.current?.contains(event.target) && !button.contains(event.target) && onClose();
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      onClose();
      button.focus();
    };
    document.addEventListener('mousedown', onPress);
    document.addEventListener('keydown', onKey);
    // It does not move with the page
    window.addEventListener('scroll', onClose, true);
    window.addEventListener('resize', onClose);
    return () => {
      document.removeEventListener('mousedown', onPress);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onClose, true);
      window.removeEventListener('resize', onClose);
    };
  }, [button, onClose]);

  return (
    <div ref={box} style={place} className="fixed z-50 w-72 py-1 bg-white rounded-xl border border-gray-200 shadow-xl">
      {choices.map(({ label, icon, color, run }) => {
        const Icon = icon;
        return (
        <button
          key={label} type="button" onClick={() => { onClose(); run(); }}
          className="flex items-center w-full px-4 py-2.5 text-sm text-left text-gray-700 hover:bg-gray-100"
        >
          <Icon className={`w-4 h-4 mr-3 flex-shrink-0 ${color}`} />
          {label}
        </button>
        );
      })}
    </div>
  );
};

const EnrollmentTable = ({ enrollments, view = 'course', currentUser, onUpdateEnrollment, onChangeFee, onEndTraining }) => {
  const [open, setOpen] = useState(null); // { id, button }
  const close = useRef(() => setOpen(null)).current;

  const isAdmin = currentUser?.role === 'admin';
  const canManage = Boolean(onUpdateEnrollment) && (isAdmin || currentUser?.role === 'instructor');
  const hasFees = enrollments.some(enrollment => enrollment.fee);
  const choicesFor = (enrollment) => (canManage ? getChoices({ enrollment, isAdmin, onEndTraining, onChangeFee, onUpdateEnrollment }) : []);
  const opened = open && enrollments.find(enrollment => enrollment._id === open.id);

  return (
    <>
      <div className="relative overflow-x-auto">
        <table className={TABLE}>
          <thead className="border-y border-gray-100 bg-gray-50">
            <tr>
              <th scope="col" className={`${TH} pl-5`}>{view === 'course' ? 'Student' : 'Course'}</th>
              <th scope="col" className={TH}>Admission number</th>
              <th scope="col" className={TH}>Enrolled on</th>
              <th scope="col" className={TH}>Training</th>
              {hasFees && <th scope="col" className={TH}>Fee paid</th>}
              <th scope="col" className={TH}>Grade</th>
              {canManage && <th scope="col" className={TH}><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {enrollments.map(enrollment => {
              const { _id: id, student, course, grade, fee } = enrollment;
              const endedOn = enrollment.completedDate || enrollment.droppedDate;
              const name = student?.user?.name || 'Unknown student';
              const person = <Person name={name} note={student?.user?.email || 'No email'} />;
              return (
                <tr key={id} className="hover:bg-gray-50">
                  <td className={`${TD} pl-5 ${view === 'course' ? 'max-w-64' : ''}`}>
                    {view === 'student' ? <Course course={course} />
                      : student?._id ? <Link to={`/students/${student._id}`} className="block">{person}</Link> : person}
                  </td>
                  <td className={`${TD} whitespace-nowrap ${enrollment.admissionNumber ? 'text-gray-900' : 'text-gray-500'}`}>
                    {enrollment.admissionNumber || 'Not given'}
                  </td>
                  <td className={`${TD} text-gray-700 whitespace-nowrap`}>
                    {formatDay(enrollment.enrollmentDate)}
                    {view === 'course' && enrollment.enrolledBy?.name && <span className="block text-xs text-gray-500">By {enrollment.enrolledBy.name}</span>}
                  </td>
                  <td className={`${TD} whitespace-nowrap`}>
                    <Badge {...getEnrollmentBadge(enrollment)} />
                    {endedOn && <span className="block mt-1 text-xs text-gray-500">{formatDay(endedOn)}</span>}
                  </td>
                  {hasFees && <td className={`${TD} whitespace-nowrap`}>{fee && <Fee {...fee} />}</td>}
                  <td className={`${TD} whitespace-nowrap`}>
                    {grade ? <Badge label={grade} color={GRADE_COLORS[grade] || 'bg-gray-100 text-gray-700'} /> : <span className="text-gray-500">Not graded</span>}
                  </td>
                  {canManage && (
                    <td className={`${TD} pr-5 text-right`}>
                      {choicesFor(enrollment).length > 0 && (
                        <button
                          type="button" aria-label={`Actions for ${name}`} title="Actions" aria-expanded={open?.id === id} className={ICON_BUTTON}
                          onClick={event => setOpen(open?.id === id ? null : { id, button: event.currentTarget })}
                        >
                          <MoreVertical className="w-5 h-5" />
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {opened && <Menu key={open.id} button={open.button} choices={choicesFor(opened)} onClose={close} />}
    </>
  );
};

export default EnrollmentTable;
