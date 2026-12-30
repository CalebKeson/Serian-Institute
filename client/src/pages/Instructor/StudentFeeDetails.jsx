// frontend/src/pages/Instructor/StudentFeeDetails.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { ArrowLeft, DollarSign, Calendar, CreditCard, Mail, Phone } from 'lucide-react';
import {
  formatCurrency, formatDate, getFeeStatusBadge, getOwedLabel, getPaymentMethodInfo
} from '../../utils/feeFormatter';
import { studentAPI } from '../../services/studentAPI';
import { paymentAPI } from '../../services/paymentAPI';
import { getAdmissionNumber } from '../../utils/admissionNumber';

const StudentFeeDetails = () => {
  const { studentId } = useParams();
  const navigate = useNavigate();
  
  const [student, setStudent] = useState(null);
  const [fees, setFees] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  
  useEffect(() => {
    let current = true;
    setLoading(true);
    Promise.all([
      studentAPI.getStudent(studentId),
      paymentAPI.getStudentFeeSummary(studentId),
      paymentAPI.getPayments({ studentId, limit: 10 })
    ])
      .then(([studentResponse, feeResponse, paymentsResponse]) => {
        if (!current) return;
        setStudent(studentResponse.data.data);
        setFees(feeResponse.data.data.paymentSummary);
        setPayments(paymentsResponse.data.data || []);
      })
      .catch(() => current && setStudent(null))
      .finally(() => current && setLoading(false));
    return () => { current = false; };
  }, [studentId, attempt]);
  
  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto animate-pulse" aria-busy="true" aria-label="Loading fee details">
        <div className="h-8 w-64 bg-gray-200 rounded mb-6" />
        <div className="h-28 bg-gray-200 rounded-xl mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {[1, 2, 3, 4].map(n => <div key={n} className="h-24 bg-gray-200 rounded-xl" />)}
        </div>
        <div className="h-48 bg-gray-200 rounded-xl mb-6" />
        <div className="h-48 bg-gray-200 rounded-xl" />
      </div>
    );
  }
  
  if (!student) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <p className="text-gray-700">This student's fee details could not be loaded.</p>
          <button
            onClick={() => setAttempt(n => n + 1)}
            className="mt-3 text-sm font-medium text-blue-600 hover:text-blue-800"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }
  
  const courses = fees.courses;
  // The day they joined their first course, not the day they were added to the system
  const joinedOn = (student.admissionNumbers || []).map(e => e.enrollmentDate).filter(Boolean).sort()[0];
  
  return (
    <>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <DollarSign className="w-6 h-6 text-green-600" />
              Student Fee Details
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              View fee payment status and history for {student?.user?.name}
            </p>
          </div>
        </div>
        
        {/* Student Information Card */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="h-14 w-14 flex-shrink-0 bg-gradient-to-r from-blue-600 to-indigo-700 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-lg">
                  {student?.user?.name?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-gray-900">{student?.user?.name}</h2>
                <p className="text-sm text-gray-500">Admission No.: {getAdmissionNumber(student)}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2">
                  <span className="flex items-center gap-1 text-sm text-gray-500">
                    <Mail className="w-3 h-3" /> {student?.user?.email}
                  </span>
                  <span className="flex items-center gap-1 text-sm text-gray-500">
                    <Phone className="w-3 h-3" /> {student?.phone || 'N/A'}
                  </span>
                </div>
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-sm text-gray-500">Student Since</p>
              <p className="text-sm font-medium text-gray-900">
                {formatDate(joinedOn)}
              </p>
            </div>
          </div>
        </div>
        
        {/* Fee Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-500">Total Fees</span>
              <DollarSign className="w-4 h-4 text-blue-500" />
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {formatCurrency(fees.totalFees)}
            </p>
          </div>
          
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-500">Total Paid</span>
              <CreditCard className="w-4 h-4 text-green-500" />
            </div>
            <p className="text-2xl font-bold text-green-600">
              {formatCurrency(fees.totalPaid)}
            </p>
          </div>
          
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-500">Outstanding</span>
              <DollarSign className="w-4 h-4 text-orange-500" />
            </div>
            <p className="text-2xl font-bold text-orange-600">
              {formatCurrency(fees.totalBalance)}
            </p>
          </div>
          
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-500">Payment Rate</span>
              <Calendar className="w-4 h-4 text-purple-500" />
            </div>
            <p className="text-2xl font-bold text-purple-600">
              {Math.round(fees.overallPercentage)}%
            </p>
            <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
              <div 
                className="bg-green-600 rounded-full h-1.5"
                style={{ width: `${Math.min(100, fees.overallPercentage)}%` }}
              />
            </div>
          </div>
        </div>
        
        {/* Course Breakdown Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-6">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="font-semibold text-gray-900">Course Fee Breakdown</h2>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Course</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Fees</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Paid</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Balance</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                 </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {courses.length > 0 ? (
                  courses.map((course) => (
                    <tr key={course.courseId} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{course.courseCode}</p>
                          <p className="text-xs text-gray-500">{course.courseName}</p>
                        </div>
                       </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {formatCurrency(course.price)}
                        {course.normalPrice !== undefined && (
                          <p className="text-xs text-gray-500">
                            Normally {formatCurrency(course.normalPrice)}
                            {course.feeReason && ` • ${course.feeReason}`}
                          </p>
                        )}
                       </td>
                      <td className="px-6 py-4 text-sm text-green-600">
                        {formatCurrency(course.paid)}
                       </td>
                      <td className="px-6 py-4 text-sm text-orange-600">
                        {formatCurrency(course.balance)}
                        {course.unpaidOnLeaving > 0 && (
                          <p className="text-xs text-gray-500">
                            {formatCurrency(course.unpaidOnLeaving)} {getOwedLabel(course.status)}
                          </p>
                        )}
                       </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs rounded-full whitespace-nowrap ${getFeeStatusBadge(course.status).color}`}>
                          {getFeeStatusBadge(course.status).label}
                        </span>
                       </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                      No course fee records found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        
        {/* Recent Payments Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="font-semibold text-gray-900">Recent Payments</h2>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Course</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Method</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Reference</th>
                 </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {payments.length > 0 ? (
                  payments.map((payment) => (
                    <tr key={payment._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {formatDate(payment.paymentDate)}
                       </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {payment.course?.name || 'N/A'}
                       </td>
                      <td className="px-6 py-4 text-sm font-medium text-green-600">
                        {formatCurrency(payment.amount)}
                       </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {payment.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : getPaymentMethodInfo(payment.paymentMethod).label}
                       </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {payment.transactionId || payment.paymentReference || payment.receiptNumber || '-'}
                       </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                      No payment records found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        
        {/* Disclaimer for Instructors */}
        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-xs text-blue-700">
            ℹ️ This is a read-only view. For any fee discrepancies or payment issues, 
            please contact the finance department.
          </p>
        </div>
      </div>
    </>
  );
};

export default StudentFeeDetails;