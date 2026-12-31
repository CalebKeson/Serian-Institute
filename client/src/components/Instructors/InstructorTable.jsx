// src/components/Instructors/InstructorTable.jsx
// The instructors on one page of the list: a table, or on a phone one box for each.

import React from 'react';
import { Link } from 'react-router';
import { Banknote, Edit, Eye, Trash2 } from 'lucide-react';
import { formatCurrency } from '../../utils/feeFormatter';
import { ICON_BUTTON, TABLE, TD, TH } from '../../utils/feesStyles';
import { getInstructorStatus, getSalaryStatus } from '../../utils/statusBadges';
import { Badge } from '../Common/PageKit';
import { Person } from '../Fees/FeesKit';

const Actions = ({ instructor, isAdmin, onPay, onDelete }) => {
  const name = instructor.user?.name;
  return (
    <div className="flex justify-end">
      <Link to={`/instructors/${instructor._id}`} className={ICON_BUTTON} title="View" aria-label={`View ${name}`}><Eye className="w-4 h-4" /></Link>
      {isAdmin && (
        <>
          <button type="button" onClick={() => onPay(instructor)} className={ICON_BUTTON} title="Record salary payment" aria-label={`Record salary payment for ${name}`}><Banknote className="w-4 h-4" /></button>
          <Link to={`/instructors/edit/${instructor._id}`} className={ICON_BUTTON} title="Edit" aria-label={`Edit ${name}`}><Edit className="w-4 h-4" /></Link>
          <button
            type="button" onClick={() => onDelete(instructor)} title="Delete" aria-label={`Delete ${name}`}
            className={`${ICON_BUTTON} hover:!bg-red-50 hover:!text-red-700`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </>
      )}
    </div>
  );
};

const InstructorTable = ({ instructors, ...actions }) => (
  <>
    <div className="hidden md:block relative overflow-x-auto">
      <table className={TABLE}>
        <thead className="border-y border-gray-100 bg-gray-50">
          <tr>
            <th scope="col" className={`${TH} pl-5`}>Instructor</th>
            <th scope="col" className={TH}>Department</th>
            <th scope="col" className={TH}>Contact</th>
            <th scope="col" className={TH}>Salary</th>
            <th scope="col" className={TH}>Status</th>
            <th scope="col" className={TH}><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {instructors.map(instructor => (
            <tr key={instructor._id} className="hover:bg-gray-50">
              <td className={`${TD} pl-5 max-w-64`}>
                <Link to={`/instructors/${instructor._id}`} className="block"><Person name={instructor.user?.name} note={instructor.employeeId} /></Link>
              </td>
              <td className={`${TD} text-gray-900`}>
                {instructor.department}
                <span className="block text-xs text-gray-500">{instructor.designation}</span>
              </td>
              <td className={`${TD} text-gray-700 whitespace-nowrap`}>
                {instructor.phone}
                <span className="block text-xs text-gray-500 truncate max-w-56" title={instructor.user?.email}>{instructor.user?.email}</span>
              </td>
              <td className={`${TD} whitespace-nowrap text-gray-900`}>
                {instructor.salary ? (
                  <>
                    <span className="block mb-1">{formatCurrency(instructor.salary)}</span>
                    <Badge {...getSalaryStatus(instructor.salaryStatus)} />
                  </>
                ) : <span className="text-gray-500">Not set</span>}
              </td>
              <td className={TD}><Badge {...getInstructorStatus(instructor.status)} /></td>
              <td className={`${TD} pr-5`}><Actions instructor={instructor} {...actions} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <ul className="md:hidden border-t border-gray-100 divide-y divide-gray-100">
      {instructors.map(instructor => (
        <li key={instructor._id} className="p-4">
          <Link to={`/instructors/${instructor._id}`} className="block"><Person name={instructor.user?.name} note={`${instructor.department} · ${instructor.phone}`} /></Link>
          <div className="mt-2 pl-12 flex items-center justify-between gap-2">
            <Badge {...getInstructorStatus(instructor.status)} />
            <Actions instructor={instructor} {...actions} />
          </div>
        </li>
      ))}
    </ul>
  </>
);

export default InstructorTable;
