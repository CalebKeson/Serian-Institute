// src/components/Students/StudentTable.jsx
// The students on one page of the list: a table, or on a phone one box for each.

import React from 'react';
import { Link } from 'react-router';
import { Edit, Eye, Trash2 } from 'lucide-react';
import { getAdmissionNumber, getJoinedOn, getTrainingStatus, NOT_ENROLLED } from '../../utils/admissionNumber';
import { ICON_BUTTON, TABLE, TD, TH } from '../../utils/feesStyles';
import { formatDay } from '../../utils/formatDay';
import { getStudentStatus, getTrainingBadge } from '../../utils/statusBadges';
import { Badge } from '../Common/PageKit';
import { Person } from '../Fees/FeesKit';

const Actions = ({ student, isAdmin, onDelete }) => {
  const name = student.user?.name;
  const isEnrolled = student.admissionNumbers?.length > 0;
  const deleteNote = isEnrolled ? 'A student who has been on a course cannot be deleted' : 'Delete';
  return (
    <div className="flex justify-end">
      <Link to={`/students/${student._id}`} className={ICON_BUTTON} title="View" aria-label={`View ${name}`}><Eye className="w-4 h-4" /></Link>
      {isAdmin && (
        <>
          <Link to={`/students/edit/${student._id}`} className={ICON_BUTTON} title="Edit" aria-label={`Edit ${name}`}><Edit className="w-4 h-4" /></Link>
          <span title={deleteNote}>
            <button
              type="button" onClick={() => onDelete(student)} disabled={isEnrolled} aria-label={`Delete ${name}`}
              className={`${ICON_BUTTON} not-disabled:hover:!bg-red-50 not-disabled:hover:!text-red-700`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </span>
        </>
      )}
    </div>
  );
};

const StudentTable = ({ students, isAdmin, onDelete }) => (
  <>
    <div className="hidden md:block relative overflow-x-auto">
      <table className={TABLE}>
        <thead className="border-y border-gray-100 bg-gray-50">
          <tr>
            <th scope="col" className={`${TH} pl-5`}>Student</th>
            <th scope="col" className={TH}>Admission number</th>
            <th scope="col" className={TH}>Phone</th>
            <th scope="col" className={TH}>Joined</th>
            <th scope="col" className={TH}>Training</th>
            <th scope="col" className={TH}>Status</th>
            <th scope="col" className={TH}><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {students.map(student => (
            <tr key={student._id} className="hover:bg-gray-50">
              <td className={`${TD} pl-5 max-w-64`}>
                <Link to={`/students/${student._id}`} className="block"><Person name={student.user?.name} note={student.user?.email || 'No email'} /></Link>
              </td>
              <td className={`${TD} text-gray-700 whitespace-nowrap`}>
                {student.admissionNumbers?.length
                  ? student.admissionNumbers.map(({ admissionNumber }) => <span key={admissionNumber} className="block">{admissionNumber}</span>)
                  : <span className="text-gray-500">{NOT_ENROLLED}</span>}
              </td>
              <td className={`${TD} whitespace-nowrap ${student.phone ? 'text-gray-700' : 'text-gray-500'}`}>{student.phone || 'Not given'}</td>
              <td className={`${TD} text-gray-700 whitespace-nowrap`}>{formatDay(getJoinedOn(student), '–')}</td>
              <td className={TD}><Badge {...getTrainingBadge(getTrainingStatus(student))} /></td>
              <td className={TD}><Badge {...getStudentStatus(student.status)} /></td>
              <td className={`${TD} pr-5`}><Actions student={student} isAdmin={isAdmin} onDelete={onDelete} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <ul className="md:hidden border-t border-gray-100 divide-y divide-gray-100">
      {students.map(student => (
        <li key={student._id} className="p-4">
          <Link to={`/students/${student._id}`} className="block"><Person name={student.user?.name} note={getAdmissionNumber(student)} /></Link>
          <div className="mt-2 pl-12 flex items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <Badge {...getTrainingBadge(getTrainingStatus(student))} />
              <Badge {...getStudentStatus(student.status)} />
            </div>
            <Actions student={student} isAdmin={isAdmin} onDelete={onDelete} />
          </div>
        </li>
      ))}
    </ul>
  </>
);

export default StudentTable;
