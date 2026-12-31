// src/components/Fees/OutstandingTable.jsx
// Students who still owe fees and, when asked for, those who were terminated or
// discontinued while owing. `students` come from the outstanding report.

import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { CheckCircle, Eye } from 'lucide-react';
import { LEFT_STATUSES, formatCurrency, getFeeStatusBadge } from '../../utils/feeFormatter';
import { canRecordPayment } from '../../utils/payments';
import { CARD, ICON_BUTTON, SELECT, TABLE, TD, TH } from '../../utils/feesStyles';
import { usePages } from '../../utils/usePages';
import ExportButtons from './ExportButtons';
import { Balance, Pager, PayButton, Person, Progress, SearchBox, SortHeading, StatusBadge } from './FeesKit';

const EXPORT_CONFIG = {
  title: 'Student Fees List',
  columns: [
    { header: 'Admission Number', accessor: 'admissionNumber' },
    { header: 'Student Name', accessor: 'studentName' },
    { header: 'Email', accessor: 'email' },
    { header: 'Phone', accessor: 'phone' },
    { header: 'Total Fees (KSh)', accessor: 'totalFees', type: 'currency' },
    { header: 'Paid (KSh)', accessor: 'totalPaid', type: 'currency' },
    { header: 'Balance (KSh)', accessor: 'totalBalance', type: 'currency' },
    { header: 'Owed When Terminated/Discontinued (KSh)', accessor: 'unpaidOnLeaving', type: 'currency' },
    { header: 'Paid %', accessor: 'paymentPercentage', type: 'percentage' },
    { header: 'Status', accessor: 'feeStatus' }
  ]
};

// What someone owed when they were terminated or discontinued is not still owed,
// so they are shown only when asked for
const hasStatus = (student, status) => {
  if (!status) return student.totalBalance > 0;
  return LEFT_STATUSES.includes(status)
    ? student.courses.some(course => course.status === status && course.unpaidOnLeaving > 0)
    : student.status === status;
};

const OutstandingTable = ({ students, showExport = true }) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState({ key: 'totalBalance', isDown: true });

  const words = search.trim().toLowerCase();
  const rows = students
    .filter(student => hasStatus(student, status))
    .filter(student => !words || [student.studentName, student.admissionNumber, student.phone, student.email]
      .some(value => value?.toLowerCase().includes(words)))
    .sort((a, b) => {
      const [x, y] = [a[sort.key], b[sort.key]];
      const order = typeof x === 'string' ? x.localeCompare(y) : x - y;
      return sort.isDown ? -order : order;
    });
  const { shown, pager } = usePages(rows);
  const owed = rows.reduce((sum, student) => sum + student.totalBalance, 0);
  const heading = { sort, onSort: setSort };

  return (
    <section className={`${CARD} overflow-hidden`} aria-label="Outstanding balances">
      <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold text-gray-900">Outstanding balances</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {rows.length} {rows.length === 1 ? 'student' : 'students'}
            {!LEFT_STATUSES.includes(status) && ` · ${formatCurrency(owed)} still owed`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchBox value={search} onChange={setSearch} placeholder="Search students" className="w-full sm:w-56" />
          <select aria-label="Fee status" value={status} onChange={e => setStatus(e.target.value)} className={SELECT}>
            <option value="">All who owe</option>
            <option value="unpaid">Not paid</option>
            <option value="partial">Balance</option>
            <option value="terminated">Terminated</option>
            <option value="discontinued">Discontinued</option>
          </select>
          {showExport && (
            <ExportButtons
              config={EXPORT_CONFIG} filename="student_fees_list"
              data={rows.map(student => ({ ...student, feeStatus: getFeeStatusBadge(student.status).label }))}
            />
          )}
        </div>
      </div>

      {rows.length ? (
        <div className="relative overflow-x-auto">
          <table className={TABLE}>
            <thead className="border-y border-gray-100 bg-gray-50">
              <tr>
                <SortHeading label="Student" field="studentName" className="pl-5" {...heading} />
                <th scope="col" className={TH}>Course</th>
                <SortHeading label="Fees" field="totalFees" isRight {...heading} />
                <SortHeading label="Paid" field="totalPaid" isRight {...heading} />
                <SortHeading label="Balance" field="totalBalance" isRight {...heading} />
                <SortHeading label="Progress" field="paymentPercentage" {...heading} />
                <th scope="col" className={TH}>Status</th>
                <th scope="col" className={TH}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {shown.map(student => (
                <tr key={student.studentId} className="hover:bg-gray-50">
                  <td className={`${TD} pl-5 whitespace-nowrap`}><Person name={student.studentName} note={student.admissionNumber} /></td>
                  <td className={`${TD} text-gray-700 min-w-44`}>{student.courses.map(course => course.courseName).join(', ')}</td>
                  <td className={`${TD} text-right text-gray-900 whitespace-nowrap`}>{formatCurrency(student.totalFees)}</td>
                  <td className={`${TD} text-right text-gray-900 whitespace-nowrap`}>{formatCurrency(student.totalPaid)}</td>
                  <td className={`${TD} text-right`}>
                    <Balance
                      balance={student.totalBalance} unpaidOnLeaving={student.unpaidOnLeaving}
                      status={student.courses.find(course => course.unpaidOnLeaving > 0)?.status}
                    />
                  </td>
                  <td className={TD}><Progress value={student.paymentPercentage} label={`Paid by ${student.studentName}`} className="w-32" /></td>
                  <td className={TD}><StatusBadge status={student.status} /></td>
                  <td className={`${TD} text-right whitespace-nowrap`}>
                    <button
                      type="button" onClick={() => navigate(`/fees/student/${student.studentId}`)} className={ICON_BUTTON}
                      title="View fees" aria-label={`View fees of ${student.studentName}`}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <PayButton
                      isSmall name={student.studentName} isBlocked={!canRecordPayment(student.studentStatus, student.totalBalance)}
                      onClick={() => navigate(`/fees/record-payment?studentId=${student.studentId}`)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="py-12 px-5 text-center text-sm text-gray-600 border-t border-gray-100">
          {!search && !status && students.length > 0 && <CheckCircle className="w-8 h-8 mx-auto mb-2 text-emerald-600" />}
          {search || status || !students.length ? 'No students match what you chose' : 'Nobody owes any fees'}
        </div>
      )}
      <Pager {...pager} />
    </section>
  );
};

export default OutstandingTable;
