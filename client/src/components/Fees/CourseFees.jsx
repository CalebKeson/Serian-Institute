// src/components/Fees/CourseFees.jsx
// The fees of everyone on one intake of a course. Instructors get the same page
// to read only.

import React, { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Eye, Percent, TrendingUp, Users, Wallet } from 'lucide-react';
import { courseAPI } from '../../services/courseAPI';
import { formatCurrency, getFeeStatusBadge } from '../../utils/feeFormatter';
import { courseFeesExportConfig } from '../../utils/exportConfigs';
import { canRecordPayment } from '../../utils/payments';
import { CARD, ICON_BUTTON, PAGE, TABLE, TD, TH } from '../../utils/feesStyles';
import { usePages } from '../../utils/usePages';
import { useSection } from '../../utils/useSection';
import Figure from '../Dashboard/Figure';
import ExportButtons from './ExportButtons';
import {
  Balance, LoadFailed, PageHeader, PageOutline, Pager, PayButton, Person, Progress, RefreshButton, SearchBox, SortHeading, StatusBadge
} from './FeesKit';

const STATUSES = ['paid', 'partial', 'unpaid', 'overpaid', 'terminated', 'discontinued'];

const Students = ({ students, courseId, readOnly }) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState({ key: 'balance', isDown: true });

  const words = search.trim().toLowerCase();
  const rows = students
    .filter(student => !status || student.status === status)
    .filter(student => !words || [student.studentName, student.admissionNumber, student.studentEmail]
      .some(value => value?.toLowerCase().includes(words)))
    .sort((a, b) => {
      const [x, y] = [a[sort.key] ?? '', b[sort.key] ?? ''];
      const order = typeof x === 'string' ? x.localeCompare(y) : x - y;
      return sort.isDown ? -order : order;
    });
  const { shown, pager } = usePages(rows);
  const heading = { sort, onSort: setSort };
  const feesOf = (id) => (readOnly ? `/instructor/students/${id}/fees` : `/fees/student/${id}`);

  return (
    <section className={`${CARD} overflow-hidden`} aria-label="Students">
      <div className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-semibold text-gray-900">Students</h2>
          <SearchBox value={search} onChange={setSearch} placeholder="Search name or number" className="w-full sm:w-64" />
        </div>
        {/* Only the statuses somebody here has */}
        <div className="flex flex-wrap gap-2">
          {['', ...STATUSES.filter(option => students.some(student => student.status === option))].map(option => (
            <button
              key={option} type="button" aria-pressed={status === option} onClick={() => setStatus(option)}
              className={`h-9 px-3.5 rounded-full border text-sm font-medium ${
                status === option ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-gray-200 text-gray-700 hover:border-blue-300'}`}
            >
              {option ? getFeeStatusBadge(option).label : 'All'}{' '}
              {option ? students.filter(student => student.status === option).length : students.length}
            </button>
          ))}
        </div>
      </div>

      {rows.length ? (
        <div className="relative overflow-x-auto">
          <table className={TABLE}>
            <thead className="border-y border-gray-100 bg-gray-50">
              <tr>
                <SortHeading label="Student" field="studentName" className="pl-5" {...heading} />
                <SortHeading label="Fee" field="coursePrice" isRight {...heading} />
                <SortHeading label="Paid" field="totalPaid" isRight {...heading} />
                <SortHeading label="Balance" field="balance" isRight {...heading} />
                <SortHeading label="Progress" field="percentage" {...heading} />
                <th scope="col" className={TH}>Status</th>
                <th scope="col" className={TH}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {shown.map(student => (
                <tr key={student.studentId} className="hover:bg-gray-50">
                  <td className={`${TD} pl-5 whitespace-nowrap`}>
                    <Person name={student.studentName} note={student.admissionNumber || 'No admission number'} />
                  </td>
                  <td className={`${TD} text-right text-gray-900 whitespace-nowrap`}>
                    {formatCurrency(student.coursePrice)}
                    {student.normalPrice !== undefined && (
                      <span className="block text-xs text-gray-500" title={student.feeReason}>Normally {formatCurrency(student.normalPrice)}</span>
                    )}
                  </td>
                  <td className={`${TD} text-right text-gray-900 whitespace-nowrap`}>{formatCurrency(student.totalPaid)}</td>
                  <td className={`${TD} text-right`}><Balance {...student} /></td>
                  <td className={TD}><Progress value={student.percentage} label={`Paid by ${student.studentName}`} className="w-32" /></td>
                  <td className={TD}><StatusBadge status={student.status} /></td>
                  <td className={`${TD} text-right whitespace-nowrap`}>
                    <button
                      type="button" onClick={() => navigate(feesOf(student.studentId))} className={ICON_BUTTON}
                      title="View fees" aria-label={`View fees of ${student.studentName}`}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {!readOnly && (
                      <PayButton
                        isSmall name={student.studentName} isBlocked={!canRecordPayment(student.studentStatus, student.balance)}
                        onClick={() => navigate(`/fees/record-payment?studentId=${student.studentId}&courseId=${courseId}`)}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="py-12 px-5 text-center text-sm text-gray-500 border-t border-gray-100">
          {students.length ? 'No students match what you chose' : 'No students on this course yet'}
        </p>
      )}
      <Pager {...pager} />
    </section>
  );
};

const CourseFees = ({ readOnly = false }) => {
  const navigate = useNavigate();
  const { courseId } = useParams();

  const load = useCallback(async () => {
    const [course, summary, students] = await Promise.all([
      courseAPI.getCourse(courseId),
      courseAPI.getCoursePaymentSummary(courseId),
      courseAPI.getCourseStudentsPaymentStatus(courseId)
    ]);
    return {
      id: courseId,
      course: course.data.data,
      summary: summary.data.data,
      students: students.data.data.students.map(({ payment, ...student }) => ({ ...student, ...payment }))
    };
  }, [courseId]);
  const { data, failed, loading, reload } = useSection(load);
  const goBack = () => navigate(-1);

  // Not the course looked at before, while this one loads
  if (data?.id !== courseId) {
    return (
      <div className={PAGE}>
        <PageHeader title="Course fees" onBack={goBack} />
        {failed
          ? <LoadFailed onRetry={reload}>The fees of this course could not be loaded.</LoadFailed>
          : <PageOutline label="the course's fees" />}
      </div>
    );
  }

  const { course, summary, students } = data;
  const owing = students.filter(student => student.balance > 0).length;
  const about = [`${course.intakeMonth} ${course.intakeYear} intake`, course.courseCode, course.duration].filter(Boolean).join(' · ');

  return (
    <div className={PAGE}>
      <PageHeader title={course.name} note={about} onBack={goBack}>
        <RefreshButton onClick={reload} isLoading={loading} />
        {!readOnly && (
          <>
            <ExportButtons
              filename={`${course.courseCode}_fee_report`} config={{ ...courseFeesExportConfig, title: `${course.name} - Fee Report` }}
              data={students.map(student => ({
                studentName: student.studentName || 'N/A',
                admissionNumber: student.admissionNumber || 'Not assigned',
                totalFees: student.coursePrice,
                amountPaid: student.totalPaid,
                balance: student.balance,
                feeStatus: getFeeStatusBadge(student.status).label,
                paymentPercentage: `${Math.round(student.percentage)}%`
              }))}
              customSummaryData={{
                courseName: course.name, courseCode: course.courseCode, expectedRevenue: summary.totalFees,
                totalCollected: summary.totalPaid, outstandingBalance: summary.totalBalance, collectionRate: summary.collectionRate,
                coursePrice: course.price, enrolledStudents: summary.enrolledStudents
              }}
            />
            <PayButton onClick={() => navigate(`/fees/record-payment?courseId=${courseId}`)} />
          </>
        )}
      </PageHeader>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <Figure isMain label="Collected" icon={TrendingUp} value={formatCurrency(summary.totalPaid)} note={`Of ${formatCurrency(summary.totalFees)} expected`} />
        <Figure label="Still owed" icon={Wallet} color="bg-orange-50 text-orange-700" value={formatCurrency(summary.totalBalance)}
          note={owing ? `By ${owing} ${owing === 1 ? 'student' : 'students'}` : 'Nobody owes'} />
        <Figure label="Collection rate" icon={Percent} color="bg-violet-50 text-violet-700"
          value={`${summary.totalBalance > 0 ? Math.min(99, Math.round(summary.collectionRate)) : Math.round(summary.collectionRate)}%`}
          note={summary.unpaidOnLeaving > 0 ? `${formatCurrency(summary.unpaidOnLeaving)} owed by those terminated or discontinued` : 'Of the fees expected'} />
        <Figure label="Students" icon={Users} color="bg-emerald-50 text-emerald-700" value={summary.totalStudents}
          note={`Fee ${formatCurrency(course.price)} · ${summary.enrolledStudents} attending now`} />
      </div>

      <Students students={students} courseId={courseId} readOnly={readOnly} />
    </div>
  );
};

export default CourseFees;
