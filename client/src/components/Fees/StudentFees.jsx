// src/components/Fees/StudentFees.jsx
// One student's fees and payments. Instructors get the same page to read only.

import React, { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { CheckCircle, CreditCard, GraduationCap, Percent, Receipt, Wallet } from 'lucide-react';
import { studentAPI } from '../../services/studentAPI';
import { paymentAPI } from '../../services/paymentAPI';
import { useAuthStore } from '../../stores/authStore';
import { formatCurrency, formatDate, getOverallFeeStatus, getPaymentMethodInfo } from '../../utils/feeFormatter';
import { NOT_ENROLLED, getAdmissionNumber, getJoinedOn } from '../../utils/admissionNumber';
import { studentFeesExportConfig } from '../../utils/exportConfigs';
import { canRecordPayment } from '../../utils/payments';
import { CARD, PAGE, SECONDARY } from '../../utils/feesStyles';
import { useSection } from '../../utils/useSection';
import Figure from '../Dashboard/Figure';
import { Initials } from '../Dashboard/DashboardLists';
import ChangeFeeModal from './ChangeFeeModal';
import ExportButtons from './ExportButtons';
import { CourseFeeItem, LoadFailed, PageHeader, PageOutline, PayButton, RefreshButton, StatusBadge } from './FeesKit';
import PaymentHistoryTable from './PaymentHistoryTable';

const toExportRow = (payment) => ({
  date: payment.paymentDate,
  course: payment.course?.name || 'N/A',
  amount: payment.amount,
  receiptNumber: payment.receiptNumber || 'N/A',
  paidBy: payment.payerName || 'N/A',
  method: getPaymentMethodInfo(payment.paymentMethod).label,
  recordedBy: payment.recordedBy?.name || 'System',
  status: payment.status
});

const StudentFees = ({ readOnly = false }) => {
  const navigate = useNavigate();
  const { studentId } = useParams();
  const { user } = useAuthStore();
  const [feeCourse, setFeeCourse] = useState(null);

  const load = useCallback(async () => {
    const [student, fees, payments] = await Promise.all([
      studentAPI.getStudent(studentId),
      paymentAPI.getStudentFeeSummary(studentId),
      paymentAPI.getPayments({ studentId, limit: 1000, status: 'all' })
    ]);
    return { id: studentId, student: student.data.data, fees: fees.data.data.paymentSummary, payments: payments.data.data };
  }, [studentId]);
  const { data, failed, loading, reload } = useSection(load);
  // Not the student looked at before, while this one loads
  const isReady = data?.id === studentId;

  const goBack = () => (readOnly ? navigate(-1) : navigate('/fees'));

  if (!isReady) {
    return (
      <div className={PAGE}>
        <PageHeader title="Student fees" onBack={goBack} />
        {failed
          ? <LoadFailed onRetry={reload}>This student&apos;s fees could not be loaded.</LoadFailed>
          : <PageOutline label="the student's fees" />}
      </div>
    );
  }

  const { student, fees, payments } = data;
  const name = student.user?.name || 'N/A';
  const joinedOn = getJoinedOn(student);
  const isBlocked = !canRecordPayment(student.status, fees.totalBalance);
  const recordPayment = (courseId) =>
    navigate(`/fees/record-payment?studentId=${studentId}${courseId ? `&courseId=${courseId}` : ''}`);

  const contacts = [student.user?.email, student.phone].filter(Boolean).join(' · ');
  const completed = payments.filter(payment => payment.status === 'completed');

  return (
    <div className={PAGE}>
      <PageHeader title="Student fees" note={readOnly ? 'To read only. The finance office corrects any mistake.' : undefined} onBack={goBack}>
        <RefreshButton onClick={reload} isLoading={loading} />
        {!readOnly && (
          <>
            <ExportButtons
              data={payments.map(toExportRow)} filename="student_fee_statement" includeDateRange buttonText="Export statement"
              config={{ ...studentFeesExportConfig, title: `${name} - Fee Statement` }}
              customSummaryData={{
                studentName: name, admissionNumber: getAdmissionNumber(student), studentEmail: student.user?.email || 'N/A',
                studentPhone: student.phone || 'N/A', totalFees: fees.totalFees, totalPaid: fees.totalPaid,
                balance: fees.totalBalance, paymentProgress: fees.overallPercentage
              }}
            />
            <PayButton onClick={() => recordPayment()} isBlocked={isBlocked} />
          </>
        )}
      </PageHeader>

      <section className={`${CARD} p-5 flex flex-col sm:flex-row sm:items-center gap-4`}>
        <Initials name={name} className="!h-14 !w-14 !text-lg bg-gradient-to-br from-blue-600 to-indigo-700 text-white" />
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold text-gray-900">{name}</h2>
          <p className="text-sm text-gray-600 mt-0.5">{getAdmissionNumber(student)}</p>
          <p className="text-sm text-gray-500 mt-0.5 break-words">
            {[contacts, joinedOn && `Joined ${formatDate(joinedOn)}`].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {student.status === 'graduated' && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              <GraduationCap className="w-3.5 h-3.5 mr-1" />Graduated
            </span>
          )}
          {fees.courses.length > 0 && <StatusBadge status={getOverallFeeStatus(fees.courses)} />}
        </div>
      </section>

      {!readOnly && isBlocked && (
        <p className="flex items-start gap-2 px-4 py-3 rounded-xl bg-blue-50 border border-blue-100 text-sm text-blue-900">
          <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          {name} has graduated and owes nothing, so no more payments can be recorded.
        </p>
      )}

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <Figure isMain label="Paid" icon={CreditCard} value={formatCurrency(fees.totalPaid)}
          note={`From ${completed.length} ${completed.length === 1 ? 'payment' : 'payments'}`} />
        <Figure label="Fees" icon={Receipt} color="bg-violet-50 text-violet-700" value={formatCurrency(fees.totalFees)}
          note={`For ${fees.courses.length} ${fees.courses.length === 1 ? 'course' : 'courses'}`} />
        <Figure label="Balance" icon={Wallet} color="bg-orange-50 text-orange-700" value={formatCurrency(fees.totalBalance)}
          note={fees.totalBalance > 0 ? 'Still owed' : 'Nothing owed'} />
        <Figure label="Paid so far" icon={Percent} color="bg-emerald-50 text-emerald-700" value={`${Math.round(fees.overallPercentage)}%`}
          note={completed[0] ? `Last on ${formatDate(completed[0].paymentDate)}` : 'No payments yet'} />
      </div>

      <section className={`${CARD} p-5`}>
        <h2 className="font-semibold text-gray-900 mb-4">Courses</h2>
        {fees.courses.length ? (
          <ul className="divide-y divide-gray-100">
            {fees.courses.map(course => {
              const number = getAdmissionNumber(student, course.courseId);
              return (
                <CourseFeeItem key={course.courseId} course={{ ...course, admissionNumber: number === NOT_ENROLLED ? '' : number }}>
                  {!readOnly && (
                    <>
                      <span title={canRecordPayment(student.status, course.balance) ? undefined : 'Graduated, nothing owed'}>
                        <button
                          type="button" className={SECONDARY} onClick={() => recordPayment(course.courseId)}
                          disabled={!canRecordPayment(student.status, course.balance)}
                        >
                          Record payment
                        </button>
                      </span>
                      {user?.role === 'admin' && (
                        <button type="button" className={SECONDARY} onClick={() => setFeeCourse(course)}>Change fee</button>
                      )}
                      <button type="button" className={SECONDARY} onClick={() => navigate(`/fees/course/${course.courseId}`)}>Course fees</button>
                    </>
                  )}
                </CourseFeeItem>
              );
            })}
          </ul>
        ) : <p className="py-8 text-center text-sm text-gray-500">Not enrolled in a course yet</p>}
      </section>

      <section className={`${CARD} overflow-hidden`}>
        <h2 className="p-5 font-semibold text-gray-900">Payments</h2>
        <PaymentHistoryTable payments={payments} showStudent={false} showActions={!readOnly} />
      </section>

      {feeCourse && (
        <ChangeFeeModal
          studentId={studentId} courseId={feeCourse.courseId} studentName={name} courseName={feeCourse.courseName} fee={feeCourse}
          onSaved={() => { setFeeCourse(null); reload(); }} onClose={() => setFeeCourse(null)}
        />
      )}
    </div>
  );
};

export default StudentFees;
