// src/components/Fees/RecordPayment.jsx
// Records a payment in three steps: the student, the course, then the payment itself.

import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { AlertCircle, Check, CheckCircle, CreditCard, GraduationCap, Landmark, Loader, Smartphone, UserPlus, Wallet } from 'lucide-react';
import { usePaymentStore } from '../../stores/paymentStore';
import { useStudentStore } from '../../stores/studentStore';
import { useCourseStore } from '../../stores/courseStore';
import { useEnrollmentStore } from '../../stores/enrollmentStore';
import { useAuthStore } from '../../stores/authStore';
import { formatCurrency, formatDate } from '../../utils/feeFormatter';
import { NO_PAYMENT_NOTE, PAYMENT_PURPOSES, canRecordPayment } from '../../utils/payments';
import { CARD, INPUT, LABEL, PAGE, PRIMARY, SECONDARY, SELECT } from '../../utils/feesStyles';
import { courseAPI } from '../../services/courseAPI';
import { enrollmentAPI } from '../../services/enrollmentAPI';
import { amountLeftToShare, newSplitLine } from '../../utils/splitPayment';
import SplitPaymentLines from './SplitPaymentLines';
import { LoadFailed, PageHeader, Person, Progress, RowsOutline, SearchBox, StatusBadge } from './FeesKit';
import { OLD_RECORD_NOTE, isPastRecord, today } from '../../utils/pastRecords';
import toast from 'react-hot-toast';
import { getAdmissionNumber } from '../../utils/admissionNumber';

const needsCode = (method) => ['mpesa', 'cooperative_bank', 'family_bank'].includes(method);

const METHODS = [
  { value: 'mpesa', label: 'M-Pesa', icon: Smartphone },
  { value: 'cooperative_bank', label: 'Co-op Bank', icon: Landmark },
  { value: 'family_bank', label: 'Family Bank', icon: Landmark },
  { value: 'cash', label: 'Cash', icon: Wallet },
  { value: 'other', label: 'Other', icon: CreditCard }
];

const PAYERS = [
  { value: 'self', label: 'Self (student)' },
  { value: 'parent', label: 'Parent' },
  { value: 'guardian', label: 'Guardian' },
  { value: 'sponsor', label: 'Sponsor' },
  { value: 'employer', label: 'Employer' },
  { value: 'other', label: 'Other' }
];

// More than this and it is quicker to search
const STUDENTS_SHOWN = 10;

const Steps = ({ step }) => (
  <ol className="flex items-center gap-2 sm:gap-3">
    {['Student', 'Course', 'Payment'].map((label, i) => {
      const number = i + 1;
      return (
        <React.Fragment key={label}>
          {i > 0 && <li aria-hidden="true" className={`flex-1 max-w-24 h-0.5 rounded ${step >= number ? 'bg-blue-600' : 'bg-gray-200'}`} />}
          <li className="flex items-center gap-2" aria-current={step === number ? 'step' : undefined}>
            <span className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-semibold ${
              step >= number ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-500'}`}
            >
              {step > number ? <Check className="w-4 h-4" aria-label="Done" /> : number}
            </span>
            <span className={`text-sm font-medium ${step >= number ? 'text-gray-900' : 'text-gray-500'}`}>{label}</span>
          </li>
        </React.Fragment>
      );
    })}
  </ol>
);

const Field = ({ id, label, error, note, className = '', children }) => (
  <div className={`min-w-0 ${className}`}>
    <label htmlFor={id} className={LABEL}>{label}</label>
    {children}
    {error
      ? <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600 flex items-center"><AlertCircle className="w-4 h-4 mr-1 flex-shrink-0" />{error}</p>
      : note && <p className="mt-1.5 text-xs text-gray-500">{note}</p>}
  </div>
);

const Group = ({ title, children }) => (
  <fieldset className="p-5 border-t border-gray-100 first:border-t-0">
    <legend className="sr-only">{title}</legend>
    <p aria-hidden="true" className="font-semibold text-gray-900 mb-4">{title}</p>
    <div className="grid sm:grid-cols-2 gap-4">{children}</div>
  </fieldset>
);

const PaymentSteps = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuthStore();
  const canEnroll = user?.role === 'admin';
  const { students, fetchStudents } = useStudentStore();
  const { fetchStudentWithEnrollments } = useStudentStore();
  const { courses, fetchCourses } = useCourseStore();
  const { enrollStudent } = useEnrollmentStore();
  const { recordPayment, loading: paymentLoading, fetchStudentFeeSummary } = usePaymentStore();

  // Get URL parameters
  const urlStudentId = searchParams.get('studentId');
  const urlCourseId = searchParams.get('courseId');

  // Form state
  const [step, setStep] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [courseFeeDetails, setCourseFeeDetails] = useState(null);
  const [studentFeeData, setStudentFeeData] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [courseSearchTerm, setCourseSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    amount: '',
    paymentMethod: 'mpesa',
    transactionId: '',
    paymentReference: '',
    receiptNumber: '',
    paymentFor: 'tuition',
    paymentDate: today(),
    notes: '',
    payerName: '',
    payerRelationship: 'self',
    payerContact: '',
    payerNotes: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  // A student named in the link is opened without showing the list first
  const [isOpening, setIsOpening] = useState(Boolean(urlStudentId));
  const [studentEnrollments, setStudentEnrollments] = useState([]);
  const [isSplit, setIsSplit] = useState(false);
  const [firstAmount, setFirstAmount] = useState('');
  const [splitLines, setSplitLines] = useState([]);
  const [alreadyRecorded, setAlreadyRecorded] = useState('');
  const [isStudentEnrolled, setIsStudentEnrolled] = useState(false);
  const [fetchingEnrollments, setFetchingEnrollments] = useState(false);
  const [fetchingFeeData, setFetchingFeeData] = useState(false);

  const loadData = async () => {
    setLoadFailed(false);
    await Promise.all([fetchStudents(1, 1000, ''), fetchCourses(1, 1000, '')]);
    if (useStudentStore.getState().error || useCourseStore.getState().error) setLoadFailed(true);
    else setDataLoaded(true);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load student fee summary when a student is selected
  useEffect(() => {
    const loadStudentFees = async () => {
      if (selectedStudent && selectedStudent._id) {
        setFetchingFeeData(true);
        try {
          const result = await fetchStudentFeeSummary(selectedStudent._id);
          
          if (result.success && result.data) {
            setStudentFeeData(result.data);
          }
        } catch (error) {
          console.error('Error loading student fee summary:', error);
        } finally {
          setFetchingFeeData(false);
        }
      }
    };
    
    if (selectedStudent) {
      loadStudentFees();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStudent]);

  // Handle URL parameters to pre-select student and course
  useEffect(() => {
    if (!dataLoaded) return;

    const preSelectFromUrl = async () => {
      if (urlStudentId && students.length > 0) {
        const student = students.find(s => 
          s._id === urlStudentId
        );
        
        if (student && canRecordPayment(student.status, student.feeBalance)) {
          setFetchingEnrollments(true);
          try {
            const result = await fetchStudentWithEnrollments(student._id);
            if (result.success && result.data) {
              setSelectedStudent(result.data);
              await loadEnrollments(student._id);
              
              if (urlCourseId) {
                const course = courses.find(c => c._id === urlCourseId);
                if (course) {
                  await handleCourseSelection(course, result.data);
                  setStep(3);
                } else {
                  setStep(2);
                }
              } else {
                setStep(2);
              }
            }
          } finally {
            setFetchingEnrollments(false);
          }
        }
      } else if (urlCourseId && courses.length > 0) {
        const course = courses.find(c => c._id === urlCourseId);
        // The student comes first; choosing one then goes straight to the payment
        if (course) setSelectedCourse(course);
      }
    };

    preSelectFromUrl().finally(() => setIsOpening(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlStudentId, urlCourseId, students, courses, dataLoaded]);

  // Check enrollment status
  useEffect(() => {
    if (selectedStudent && selectedCourse) {
      setIsStudentEnrolled(studentEnrollments.some(e => e.course?._id === selectedCourse._id));
    } else {
      setIsStudentEnrolled(false);
    }
  }, [selectedStudent, selectedCourse, studentEnrollments]);

  // Every course the student has been on, including any they finished or left
  const loadEnrollments = async (studentId) => {
    const result = await enrollmentAPI.getStudentEnrollments(studentId, 'all');
    setStudentEnrollments(result.data || []);
  };

  const stopSplitting = () => {
    setIsSplit(false);
    setFirstAmount('');
    setSplitLines([]);
  };

  // What this student has paid and still owes for the course
  const handleCourseSelection = async (course, student) => {
    setSelectedCourse(course);
    setFetchingFeeData(true);
    
    try {
      // The server knows what this student pays, which is not always the course's price
      const response = await courseAPI.getStudentCoursePayments(course._id, student._id);
      const { paymentSummary, payments } = response.data.data;
      const completed = payments.filter(p => p.status === 'completed');
      const remainingBalance = paymentSummary.balance;

      const feeDetails = {
        courseId: course._id,
        courseCode: course.courseCode,
        courseName: course.name,
        price: paymentSummary.totalFees,
        normalPrice: paymentSummary.normalPrice,
        paid: paymentSummary.totalPaid,
        balance: remainingBalance,
        percentage: paymentSummary.percentage,
        status: paymentSummary.status,
        paymentsCount: completed.length,
        lastPaymentDate: completed[0]?.date || null
      };
      setCourseFeeDetails(feeDetails);
      
      // Auto-populate amount with outstanding balance
      setFormData(prev => ({ 
        ...prev, 
        amount: remainingBalance > 0 ? remainingBalance.toString() : ''
      }));
      
    } catch (error) {
      console.error('Error calculating fee details:', error);
      // Fallback: use course price only
      setCourseFeeDetails({
        courseId: course._id,
        courseCode: course.courseCode,
        courseName: course.name,
        price: course.price || 0,
        paid: 0,
        balance: course.price || 0,
        percentage: 0,
        status: 'unpaid',
        paymentsCount: 0,
        lastPaymentDate: null
      });
      setFormData(prev => ({ ...prev, amount: course.price?.toString() || '' }));
    } finally {
      setFetchingFeeData(false);
    }
  };

  const handleSelectStudent = async (student) => {
    setSelectedStudent(student);
    setStudentFeeData(null);
    stopSplitting();
    setSearchTerm('');
    
    setFetchingEnrollments(true);
    try {
      const result = await fetchStudentWithEnrollments(student._id);
      if (result.success && result.data) {
        setSelectedStudent(result.data);
      }
      await loadEnrollments(student._id);
    } catch (error) {
      console.error('Error fetching student enrollments:', error);
      toast.error('Failed to fetch student enrollments');
    } finally {
      setFetchingEnrollments(false);
    }
    
    if (selectedCourse) {
      await handleCourseSelection(selectedCourse, student);
      setStep(3);
    } else {
      setStep(2);
    }
  };

  const handleSelectCourse = async (course) => {
    await handleCourseSelection(course, selectedStudent);
    setCourseSearchTerm('');
    setStep(3);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setAlreadyRecorded('');

    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!selectedStudent) newErrors.student = 'Please select a student';
    if (!selectedCourse) newErrors.course = 'Please select a course';
    if (!formData.amount || parseFloat(formData.amount) <= 0) newErrors.amount = 'Please enter a valid amount';
    if (isSplit) {
      if (!splitLines.length) newErrors.split = 'Add another share, or stop splitting this payment';
      else if ([firstAmount, ...splitLines.map(l => l.amount)].some(a => !(Number(a) > 0))) newErrors.split = 'Enter an amount for every share';
      else if (splitLines.some(l => !l.studentId || !l.courseId)) newErrors.split = 'Choose a student and course for every share';
      else if (amountLeftToShare(formData.amount, firstAmount, splitLines) !== 0) newErrors.split = 'The shares must add up to the amount paid';
    }
    if (!formData.paymentMethod) newErrors.paymentMethod = 'Payment method is required';
    if (!formData.receiptNumber) newErrors.receiptNumber = 'Receipt number is required';
    if (!formData.payerName || !formData.payerName.trim()) newErrors.payerName = 'Payer name is required';
    
    if (formData.paymentMethod === 'mpesa' && !formData.transactionId) {
      newErrors.transactionId = 'M-Pesa transaction ID is required';
    }
    if (['cooperative_bank', 'family_bank'].includes(formData.paymentMethod) && !formData.transactionId) {
      newErrors.transactionId = 'Bank reference number is required';
    }
    if (!formData.paymentFor) newErrors.paymentFor = 'Payment purpose is required';
    if (!formData.paymentDate) newErrors.paymentDate = 'Payment date is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e, { shareOfExisting = false } = {}) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);

    try {
      const mainAmount = parseFloat(isSplit ? firstAmount : formData.amount);
      const paymentData = {
        splits: [
          { studentId: selectedStudent._id, courseId: selectedCourse._id, amount: mainAmount },
          ...(isSplit ? splitLines : []).map(l => ({
            studentId: l.studentId,
            courseId: l.courseId,
            amount: parseFloat(l.amount)
          }))
        ],
        shareOfExisting,
        paymentMethod: formData.paymentMethod,
        transactionId: needsCode(formData.paymentMethod) ? formData.transactionId : undefined,
        paymentReference: formData.paymentReference || undefined,
        receiptNumber: formData.receiptNumber.toUpperCase().trim(),
        paymentFor: formData.paymentFor,
        paymentDate: formData.paymentDate,
        notes: formData.notes || undefined,
        payerName: formData.payerName.trim(),
        payerRelationship: formData.payerRelationship,
        payerContact: formData.payerContact || undefined,
        payerNotes: formData.payerNotes || undefined
      };

      const result = await recordPayment(paymentData);

      if (result.success) {
        navigate('/fees');
      } else {
        setAlreadyRecorded(result.canShare ? result.message : '');
      }
    } catch (error) {
      console.error('Payment error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEnrollAndPay = async () => {
    // Check the form first, so nobody is enrolled by a payment that cannot be saved
    if (!validateForm()) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      const enrollResult = await enrollStudent(
        selectedCourse._id,
        selectedStudent._id,
        'Enrolled via payment'
      );
      
      if (enrollResult.success) {
        await loadEnrollments(selectedStudent._id);
        await handleSubmit(new Event('submit'));
      } else {
        toast.error('Failed to enroll student');
        setIsSubmitting(false);
      }
    } catch (error) {
      console.error('Enrollment error:', error);
      toast.error('Failed to enroll student');
      setIsSubmitting(false);
    }
  };

  // Filter students
  const filteredStudents = students.filter(student => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      student.user?.name?.toLowerCase().includes(searchLower) ||
      getAdmissionNumber(student).toLowerCase().includes(searchLower) ||
      student.user?.email?.toLowerCase().includes(searchLower)
    );
  });

  // Intakes still running, plus any the student is already on
  const filteredCourses = courses.filter(course =>
    course.status === 'active' || studentEnrollments.some(e => e.course?._id === course._id)
  ).map(course => {
    // Calculate fee status for this course if student is selected
    let fee = course.price || 0;
    let outstandingBalance = fee;
    let paidAmount = 0;
    let paymentStatus = 'unpaid';
    
    // Check if we have fee data for this course from the fetched student fee summary
    if (selectedStudent && studentFeeData) {
      // Try different possible data structures
      let courseFee = null;
      
      if (studentFeeData.paymentSummary?.courses) {
        courseFee = studentFeeData.paymentSummary.courses.find(
          c => c.courseId === course._id || c.courseCode === course.courseCode
        );
      } else if (studentFeeData.outstandingBalances) {
        courseFee = studentFeeData.outstandingBalances.find(
          c => c.courseId === course._id || c.courseCode === course.courseCode
        );
      } else if (studentFeeData.courses) {
        courseFee = studentFeeData.courses.find(
          c => c.courseId === course._id || c.courseCode === course.courseCode
        );
      }
      
      if (courseFee) {
        fee = courseFee.price ?? courseFee.totalPrice ?? fee;
        paidAmount = courseFee.paid ?? courseFee.totalPaid ?? 0;
        outstandingBalance = courseFee.balance ?? courseFee.remainingBalance ?? fee;
        paymentStatus = courseFee.status;
      }
    }
    
    return {
      ...course,
      fee,
      outstandingBalance,
      paidAmount,
      paymentStatus
    };
  }).filter(course => {
    if (!courseSearchTerm) return true;
    const searchLower = courseSearchTerm.toLowerCase();
    return (
      course.name?.toLowerCase().includes(searchLower) ||
      course.courseCode?.toLowerCase().includes(searchLower)
    );
  });

  const isOnCourse = (course) => studentEnrollments.some(e => e.course?._id === course._id);
  // A graduate can still pay for a course they owe for, or be put on a new one
  const isCourseBlocked = (course) =>
    isOnCourse(course) && !canRecordPayment(selectedStudent?.status, course.outstandingBalance);

  const goBack = () => {
    if (step === 1) navigate('/fees');
    else setStep(step - 1);
  };
  const header = <PageHeader title="Record payment" note="Pick the student and the course, then enter the payment" onBack={goBack} />;

  if (loadFailed) {
    return <div className={PAGE}>{header}<LoadFailed onRetry={loadData}>The students and courses could not be loaded.</LoadFailed></div>;
  }

  const isWaiting = !dataLoaded || isOpening || fetchingEnrollments || (step === 2 && fetchingFeeData);
  const linkedStudent = dataLoaded && urlStudentId ? students.find(s => s._id === urlStudentId) : null;
  const isLinkBlocked = linkedStudent && !canRecordPayment(linkedStudent.status, linkedStudent.feeBalance);
  const isSaving = isSubmitting || paymentLoading;
  const isCourseSettled = isStudentEnrolled && courseFeeDetails && !canRecordPayment(selectedStudent?.status, courseFeeDetails.balance);

  const inputProps = (name) => ({
    id: name, name, value: formData[name], onChange: handleChange,
    'aria-invalid': Boolean(errors[name]) || undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
    className: `${INPUT} ${errors[name] ? '!border-red-400' : ''}`
  });

  return (
    <div className={PAGE}>
      {header}

      <div className={`${CARD} p-5`}><Steps step={step} /></div>

      <div className="grid xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2 min-w-0">
          {isWaiting && (
            <div className={`${CARD} py-3`} role="status">
              <span className="sr-only">Loading</span>
              <RowsOutline />
            </div>
          )}

          {/* Step 1: the student */}
          {!isWaiting && step === 1 && (
            <section className={`${CARD} overflow-hidden`} aria-label="Choose the student">
              <div className="p-5 space-y-4">
                <h2 className="font-semibold text-gray-900">Who is this payment for?</h2>
                {isLinkBlocked && (
                  <p className="px-4 py-3 rounded-xl bg-blue-50 border border-blue-100 text-sm text-blue-900">
                    {linkedStudent.user?.name} has graduated and owes nothing, so no more payments can be recorded.
                  </p>
                )}
                <SearchBox value={searchTerm} onChange={setSearchTerm} placeholder="Search name, admission number or email" autoFocus />
              </div>
              {filteredStudents.length ? (
                <ul className="border-t border-gray-100 divide-y divide-gray-100">
                  {filteredStudents.slice(0, STUDENTS_SHOWN).map(student => {
                    const isBlocked = !canRecordPayment(student.status, student.feeBalance);
                    return (
                      <li key={student._id}>
                        <button
                          type="button" onClick={() => handleSelectStudent(student)} disabled={isBlocked}
                          className="w-full flex items-center justify-between gap-4 px-5 py-3 text-left text-sm enabled:hover:bg-blue-50 disabled:cursor-not-allowed disabled:bg-gray-50"
                        >
                          <div className={`min-w-0 ${isBlocked ? 'opacity-60' : ''}`}>
                            <Person name={student.user?.name} note={getAdmissionNumber(student)} />
                          </div>
                          {isBlocked ? (
                            <span className="inline-flex items-center text-xs text-gray-600 text-right">
                              <GraduationCap className="w-4 h-4 mr-1.5 flex-shrink-0" />{NO_PAYMENT_NOTE}
                            </span>
                          ) : student.feeBalance > 0 && (
                            <span className="text-right whitespace-nowrap">
                              <span className="block font-semibold text-orange-700">{formatCurrency(student.feeBalance)}</span>
                              <span className="block text-xs text-gray-500">still owed</span>
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="py-12 text-center text-sm text-gray-500 border-t border-gray-100">No students found</p>}
              {filteredStudents.length > STUDENTS_SHOWN && (
                <p className="px-5 py-3 border-t border-gray-100 text-sm text-gray-500">
                  Showing {STUDENTS_SHOWN} of {filteredStudents.length}. Search to find the others.
                </p>
              )}
            </section>
          )}

          {/* Step 2: the course */}
          {!isWaiting && step === 2 && selectedStudent && (
            <section className={`${CARD} overflow-hidden`} aria-label="Choose the course">
              <div className="p-5 space-y-4">
                <h2 className="font-semibold text-gray-900">Which course is it for?</h2>
                <SearchBox value={courseSearchTerm} onChange={setCourseSearchTerm} placeholder="Search course name or code" />
              </div>
              {filteredCourses.length ? (
                <ul className="border-t border-gray-100 divide-y divide-gray-100">
                  {/* Their own courses first */}
                  {[...filteredCourses].sort((a, b) => isOnCourse(b) - isOnCourse(a)).map(course => {
                    const isBlocked = isCourseBlocked(course);
                    return (
                      <li key={course._id}>
                        <button
                          type="button" onClick={() => handleSelectCourse(course)} disabled={isBlocked}
                          className="w-full px-5 py-4 text-left text-sm enabled:hover:bg-blue-50 disabled:cursor-not-allowed disabled:bg-gray-50"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                              <p className="font-medium text-gray-900">{course.name}</p>
                              <p className="text-xs text-gray-500 mt-0.5">{course.intakeMonth} {course.intakeYear} intake · {course.courseCode}</p>
                            </div>
                            {isOnCourse(course)
                              ? <StatusBadge status={course.paymentStatus} />
                              : <span className="text-xs text-gray-500 whitespace-nowrap">Not enrolled</span>}
                          </div>
                          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-600">
                            <span>Fee {formatCurrency(course.fee)}</span>
                            {isOnCourse(course) && <span>Paid {formatCurrency(course.paidAmount)}</span>}
                            {isOnCourse(course) && <span>Balance {formatCurrency(course.outstandingBalance)}</span>}
                            {isBlocked && <span className="font-medium text-gray-700">{NO_PAYMENT_NOTE}</span>}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="py-12 text-center text-sm text-gray-500 border-t border-gray-100">No courses found</p>}
            </section>
          )}

          {/* Step 3: the payment */}
          {!isWaiting && step === 3 && selectedStudent && selectedCourse && (
            <form onSubmit={handleSubmit} noValidate className={`${CARD} overflow-hidden`}>
              <Group title="The payment">
                <Field id="amount" label="Amount (KSh) *" error={errors.amount}
                  note={courseFeeDetails?.balance > 0 ? `${formatCurrency(courseFeeDetails.balance)} is still owed` : undefined}
                >
                  <input type="number" min="0" step="0.01" placeholder="0" {...inputProps('amount')} />
                </Field>
                <Field id="paymentDate" label="Date paid *" error={errors.paymentDate}
                  note={isPastRecord(formData.paymentDate) ? OLD_RECORD_NOTE : undefined}
                >
                  <input type="date" max={today()} {...inputProps('paymentDate')} />
                </Field>

                <div className="sm:col-span-2 space-y-3">
                  <label className="inline-flex items-center text-sm text-gray-700 cursor-pointer">
                    <input
                      type="checkbox" checked={isSplit} className="w-4 h-4 mr-2 accent-blue-600"
                      onChange={(e) => {
                        if (!e.target.checked) return stopSplitting();
                        setIsSplit(true);
                        setSplitLines([newSplitLine()]);
                      }}
                    />
                    This payment covers more than one student or course
                  </label>
                  {isSplit && (
                    <SplitPaymentLines
                      total={formData.amount} students={students} mainStudent={selectedStudent} mainCourse={selectedCourse}
                      firstAmount={firstAmount} onFirstAmountChange={setFirstAmount} lines={splitLines} onChange={setSplitLines} error={errors.split}
                    />
                  )}
                </div>

                <div className="sm:col-span-2">
                  <p className={LABEL}>How it was paid *</p>
                  <div role="group" aria-label="How it was paid" className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {METHODS.map(({ value, label, icon }) => {
                      const Icon = icon;
                      const isChosen = formData.paymentMethod === value;
                      return (
                        <button
                          key={value} type="button" aria-pressed={isChosen}
                          onClick={() => setFormData(prev => ({ ...prev, paymentMethod: value }))}
                          className={`flex items-center sm:flex-col gap-2 p-3 rounded-xl border text-sm font-medium ${
                            isChosen ? 'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-600' : 'border-gray-200 text-gray-700 hover:border-blue-300'}`}
                        >
                          <Icon className={`w-5 h-5 ${isChosen ? 'text-blue-600' : 'text-gray-400'}`} />
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Field id="receiptNumber" label="Receipt number *" error={errors.receiptNumber} note="From the receipt book">
                  <input type="text" autoComplete="off" {...inputProps('receiptNumber')} />
                </Field>
                {needsCode(formData.paymentMethod) && (
                  <Field id="transactionId" label={formData.paymentMethod === 'mpesa' ? 'M-Pesa code *' : 'Bank reference *'} error={errors.transactionId}>
                    <input type="text" autoComplete="off" placeholder={formData.paymentMethod === 'mpesa' ? 'e.g. QW22G4H5J6' : 'e.g. REF-2026-001'} {...inputProps('transactionId')} />
                  </Field>
                )}
                <Field id="paymentFor" label="What it is for *" error={errors.paymentFor}>
                  <select {...inputProps('paymentFor')} className={`${SELECT} w-full`}>
                    {Object.entries(PAYMENT_PURPOSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </Field>
                <Field id="paymentReference" label="Your own reference (optional)">
                  <input type="text" {...inputProps('paymentReference')} />
                </Field>
              </Group>

              <Group title="Who paid">
                <Field id="payerName" label="Name *" error={errors.payerName}>
                  <input type="text" placeholder="Full name" {...inputProps('payerName')} />
                </Field>
                <Field id="payerRelationship" label="Relationship to the student *">
                  <select {...inputProps('payerRelationship')} className={`${SELECT} w-full`}>
                    {PAYERS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </Field>
                <Field id="payerContact" label="Phone or email (optional)">
                  <input type="text" {...inputProps('payerContact')} />
                </Field>
                <Field id="payerNotes" label="Note about the payer (optional)">
                  <input type="text" {...inputProps('payerNotes')} />
                </Field>
                <Field id="notes" label="Notes about this payment (optional)" className="sm:col-span-2">
                  <textarea rows={3} {...inputProps('notes')} className={`${INPUT} !h-auto py-2`} />
                </Field>
              </Group>

              <div className="px-5 pb-5 space-y-4">
                {!isStudentEnrolled && (
                  <div className="px-4 py-3 rounded-xl bg-yellow-50 border border-yellow-200 text-sm text-yellow-900">
                    <p className="font-medium">This student is not enrolled in this course</p>
                    <p className="mt-0.5">
                      {canEnroll ? 'You can enrol them and record the payment together.' : 'Ask an admin to enrol them before you record the payment.'}
                    </p>
                  </div>
                )}

                {isCourseSettled && (
                  <p className="px-4 py-3 rounded-xl bg-blue-50 border border-blue-100 text-sm text-blue-900">
                    {selectedStudent.user?.name} has graduated and owes nothing for this course, so no more payments can be recorded.
                  </p>
                )}

                {/* The code is already recorded: another share of it, or a mistake? */}
                {alreadyRecorded && (
                  <div role="alert" className="px-4 py-3 rounded-xl bg-yellow-50 border border-yellow-200 text-sm text-yellow-900">
                    <p>{alreadyRecorded}</p>
                    <p className="mt-1">If this is another share of that same payment, save it as a share. If not, correct the code or receipt number.</p>
                    <button type="button" disabled={isSubmitting} onClick={(e) => handleSubmit(e, { shareOfExisting: true })} className={`${SECONDARY} mt-3`}>
                      Save as a share of that payment
                    </button>
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setStep(2)} className={SECONDARY}>Back</button>
                  <button
                    type={isStudentEnrolled ? 'submit' : 'button'} onClick={isStudentEnrolled ? undefined : handleEnrollAndPay}
                    disabled={isSaving || isCourseSettled || (!isStudentEnrolled && !canEnroll)} className={PRIMARY}
                  >
                    {isSaving ? <Loader className="w-4 h-4 mr-2 animate-spin" />
                      : isStudentEnrolled ? <CheckCircle className="w-4 h-4 mr-2" /> : <UserPlus className="w-4 h-4 mr-2" />}
                    {isSaving ? 'Saving…' : isStudentEnrolled ? 'Record payment' : 'Enrol and record payment'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* What has been chosen so far */}
        <aside className={`${CARD} p-5 xl:sticky xl:top-5`} aria-label="Chosen so far">
          <h2 className="font-semibold text-gray-900 mb-4">Chosen so far</h2>
          <div className="space-y-4 text-sm">
            {selectedStudent ? (
              <div className="flex items-start justify-between gap-3">
                <Person name={selectedStudent.user?.name} note={getAdmissionNumber(selectedStudent, isStudentEnrolled ? selectedCourse : null)} />
                {step > 1 && <button type="button" onClick={() => setStep(1)} className="font-medium text-blue-600 hover:text-blue-800">Change</button>}
              </div>
            ) : <p className="text-gray-500">No student yet</p>}

            {selectedCourse && (
              <div className="pt-4 border-t border-gray-100 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-gray-900">{selectedCourse.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{selectedCourse.intakeMonth} {selectedCourse.intakeYear} intake</p>
                </div>
                {step > 2 && <button type="button" onClick={() => setStep(2)} className="font-medium text-blue-600 hover:text-blue-800">Change</button>}
              </div>
            )}

            {step === 3 && courseFeeDetails && !fetchingFeeData && (
              <div className="pt-4 border-t border-gray-100">
                <dl className="space-y-2">
                  {[
                    ['Fee', courseFeeDetails.price],
                    ['Paid', courseFeeDetails.paid],
                    ['Balance', courseFeeDetails.balance]
                  ].map(([label, amount]) => (
                    <div key={label} className="flex justify-between">
                      <dt className="text-gray-500">{label}</dt>
                      <dd className={`font-semibold ${label === 'Balance' && amount > 0 ? 'text-orange-700' : 'text-gray-900'}`}>{formatCurrency(amount)}</dd>
                    </div>
                  ))}
                </dl>
                <Progress value={courseFeeDetails.percentage} label="Paid so far" className="mt-3" />
                <p className="mt-3 text-xs text-gray-500">
                  {courseFeeDetails.normalPrice !== undefined && `Normal fee ${formatCurrency(courseFeeDetails.normalPrice)}. `}
                  {courseFeeDetails.lastPaymentDate ? `Last paid on ${formatDate(courseFeeDetails.lastPaymentDate)}.` : 'No payments yet.'}
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

// Another link, such as the menu's, starts the steps again
const RecordPayment = () => <PaymentSteps key={useLocation().search} />;

export default RecordPayment;
