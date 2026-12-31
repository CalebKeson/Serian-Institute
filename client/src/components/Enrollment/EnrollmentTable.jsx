// src/components/Enrollment/EnrollmentTable.jsx - COMPLETE FIXED DROPDOWN AS POPUP

import React, { useState, useEffect, useRef } from 'react';
import {
  Award,
  MoreVertical,
  CheckCircle,
  XCircle,
  Clock,
  UserMinus,
  CalendarDays,
  RefreshCw,
  Wallet
} from 'lucide-react';
import { formatCurrency, getOwedLabel } from '../../utils/feeFormatter';
import { getInstructorName } from '../../utils/courseInstructor';

const EnrollmentTable = ({ 
  enrollments, 
  loading, 
  onUpdateEnrollment,
  onChangeFee,
  onEndTraining,
  currentUser,
  view = 'course',
  onViewCourse
}) => {
  const [showActionsMenu, setShowActionsMenu] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 });
  const menuRef = useRef(null);
  const buttonRefs = useRef({});

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      const menuElement = menuRef.current;
      const buttonElement = buttonRefs.current[showActionsMenu];
      
      if (menuElement && !menuElement.contains(event.target)) {
        if (buttonElement && !buttonElement.contains(event.target)) {
          setShowActionsMenu(null);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showActionsMenu]);

  // Close dropdown on escape key
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setShowActionsMenu(null);
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  // Calculate dropdown position when opened
  useEffect(() => {
    if (showActionsMenu) {
      const button = buttonRefs.current[showActionsMenu];
      if (button) {
        const rect = button.getBoundingClientRect();
        // Position dropdown below the button with some offset
        // Near the bottom of the screen, open above the button instead
        const menuHeight = onChangeFee ? 190 : 150;
        const top = rect.bottom + menuHeight > window.innerHeight ? rect.top - menuHeight : rect.bottom + 4;
        const left = Math.max(8, rect.right - 250); // Align right edge with button
        setDropdownPosition({ top, left });
      }
    }
  }, [showActionsMenu, onChangeFee]);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const getStatusBadge = ({ status, leftReason }) => {
    const statusConfig = {
      enrolled: { 
        color: 'bg-green-100 text-green-800', 
        icon: CheckCircle, 
        label: 'Enrolled' 
      },
      dropped: { 
        color: leftReason === 'terminated' ? 'bg-red-100 text-red-800' : 'bg-orange-100 text-orange-800', 
        icon: leftReason === 'terminated' ? XCircle : UserMinus, 
        label: leftReason === 'terminated' ? 'Terminated' : 'Discontinued' 
      },
      completed: { 
        color: 'bg-blue-100 text-blue-800', 
        icon: Award, 
        label: 'Completed' 
      },
      waitlisted: { 
        color: 'bg-yellow-100 text-yellow-800', 
        icon: Clock, 
        label: 'Waitlisted' 
      }
    };
    
    const config = statusConfig[status] || statusConfig.enrolled;
    const IconComponent = config.icon;
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        <IconComponent className="w-3 h-3 mr-1" />
        {config.label}
      </span>
    );
  };

  const getGradeBadge = (grade) => {
    if (!grade) {
      return (
        <span className="text-xs text-gray-500">Not graded</span>
      );
    }
    
    const gradeColors = {
      'A': 'bg-green-100 text-green-800',
      'B': 'bg-blue-100 text-blue-800',
      'C': 'bg-yellow-100 text-yellow-800',
      'D': 'bg-orange-100 text-orange-800',
      'F': 'bg-red-100 text-red-800'
    };
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${gradeColors[grade] || 'bg-gray-100 text-gray-800'}`}>
        {grade}
      </span>
    );
  };

  const getFeeDisplay = (fee) => {
    if (!fee) return null;
    const { status, price, normalPrice, feeReason, paid, balance, unpaidOnLeaving } = fee;
    const note = unpaidOnLeaving > 0 ? `${formatCurrency(unpaidOnLeaving)} ${getOwedLabel(status)}`
      : balance > 0 ? `${formatCurrency(balance)} balance`
      : paid > price ? 'Overpaid'
      : paid === price ? 'Cleared' : null;
    return (
      <>
        <p className="text-sm text-gray-900">{formatCurrency(paid)} of {formatCurrency(price)}</p>
        {note && <p className={`text-xs ${balance > 0 ? 'text-orange-600' : 'text-gray-500'}`}>{note}</p>}
        {normalPrice !== undefined && (
          <p className="text-xs text-purple-700 max-w-[11.25rem] truncate" title={`Normal fee ${formatCurrency(normalPrice)}. ${feeReason}`}>
            Agreed fee: {feeReason}
          </p>
        )}
      </>
    );
  };

  const getAdmissionNumberDisplay = (admissionNumber) => {
    if (!admissionNumber) {
      return (
        <span className="text-sm text-gray-400 italic">
          Not assigned
        </span>
      );
    }
    
    return (
      <div className="flex flex-col">
        <code className="text-sm font-mono font-medium text-purple-700 bg-purple-50 px-2 py-1 rounded whitespace-nowrap">
          {admissionNumber}
        </code>
      </div>
    );
  };

  // The page asks for the date first
  const endTraining = (enrollment, outcome) => {
    setShowActionsMenu(null);
    onEndTraining(enrollment, outcome);
  };

  const handleStatusChange = async (enrollment, newStatus) => {
    setActionLoading(true);
    try {
      await onUpdateEnrollment(enrollment._id, { status: newStatus });
      setShowActionsMenu(null);
    } finally {
      setActionLoading(false);
    }
  };

  const toggleActionsMenu = (enrollmentId, e) => {
    e.stopPropagation();
    if (showActionsMenu === enrollmentId) {
      setShowActionsMenu(null);
    } else {
      setShowActionsMenu(enrollmentId);
      // Position will be calculated by the useEffect
    }
  };

  const canManage = Boolean(onUpdateEnrollment) && ['admin', 'instructor'].includes(currentUser?.role);
  const showFees = enrollments?.some(e => e.fee);
  // Only an admin enrolls students or marks them as having left
  const canEnroll = currentUser?.role === 'admin';

  if (loading || actionLoading) {
    return (
      <div className="animate-pulse">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex items-center space-x-4 p-4 border-b border-gray-200">
            <div className="rounded-full bg-gray-200 h-10 w-10"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-200 rounded w-1/4"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // The page around the table says why it is empty
  if (!enrollments?.length) return null;

  return (
    <div className="relative overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-300">
        <thead className="bg-gray-50">
          <tr>
            {view === 'course' ? (
              <>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Admission No.
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Enrolled On
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                {showFees && (
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fee
                  </th>
                )}
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Grade
                </th>
                {canManage && (
                  <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                )}
              </>
            ) : (
              <>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Course
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Admission No.
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Enrolled On
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Grade
                </th>
                {canManage && (
                  <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                )}
              </>
            )}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {enrollments.map((enrollment) => {
            const studentName = enrollment.student?.user?.name || enrollment.studentName || 'Unknown Student';
            const studentEmail = enrollment.student?.user?.email || '';
            const courseName = enrollment.course?.name || enrollment.courseName || 'N/A';
            const courseCode = enrollment.course?.courseCode || enrollment.courseCode || 'N/A';
            const instructorName = getInstructorName(enrollment.course) || 'Unassigned';
            
            return (
              <tr key={enrollment._id} className="hover:bg-gray-50 transition-colors">
                {view === 'course' ? (
                  <>
                    <td className="px-4 py-3">
                      <div className="flex items-center">
                        <div className="h-10 w-10 flex-shrink-0 bg-purple-100 rounded-full flex items-center justify-center">
                          <span className="text-purple-700 font-medium text-sm">
                            {studentName?.charAt(0).toUpperCase() || '?'}
                          </span>
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            {studentName}
                          </div>
                          <div className="text-xs text-gray-500 max-w-[11.25rem] truncate" title={studentEmail}>
                            {studentEmail}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {getAdmissionNumberDisplay(enrollment.admissionNumber)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-sm text-gray-900 flex items-center">
                        {formatDate(enrollment.enrollmentDate)}
                      </div>
                      <div className="text-xs text-gray-500">
                        By: {enrollment.enrolledBy?.name || 'System'}
                      </div>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="px-4 py-3">
                      <div className="flex items-center">
                        <div className="h-10 w-10 flex-shrink-0 bg-gradient-to-r from-purple-600 to-indigo-700 rounded-lg flex items-center justify-center">
                          <span className="text-white font-medium text-sm">
                            {courseCode?.charAt(0) || 'C'}
                          </span>
                        </div>
                        <div className="ml-4">
                          <button
                            onClick={() => onViewCourse && onViewCourse(enrollment.course?._id)}
                            className="text-sm font-medium text-gray-900 hover:text-purple-600 hover:underline text-left"
                          >
                            {courseCode} - {courseName}
                          </button>
                          <div className="text-sm text-gray-500">
                            Instructor: {instructorName}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {getAdmissionNumberDisplay(enrollment.admissionNumber)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-sm text-gray-900 flex items-center">
                        {formatDate(enrollment.enrollmentDate)}
                      </div>
                    </td>
                  </>
                )}

                <td className="px-4 py-3 whitespace-nowrap">
                  {getStatusBadge(enrollment)}
                  {(enrollment.completedDate || enrollment.droppedDate) && (
                    <p className="mt-1 text-xs text-gray-500">
                      {formatDate(enrollment.completedDate || enrollment.droppedDate)}
                    </p>
                  )}
                </td>

                {showFees && (
                  <td className="px-4 py-3 whitespace-nowrap">
                    {getFeeDisplay(enrollment.fee)}
                  </td>
                )}

                <td className="px-4 py-3 whitespace-nowrap">
                  {getGradeBadge(enrollment.grade)}
                </td>

                {canManage && (
                  <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium">
                    {(canEnroll || enrollment.status === 'enrolled') && (
                    <div className="relative inline-block">
                      <button
                        ref={(el) => (buttonRefs.current[enrollment._id] = el)}
                        onClick={(e) => toggleActionsMenu(enrollment._id, e)}
                        disabled={actionLoading}
                        className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50"
                        title="Actions"
                      >
                        <MoreVertical className="w-5 h-5" />
                      </button>
                    </div>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Dropdown Menu - Positioned absolutely as a clean popup */}
      {showActionsMenu && (
        <div 
          ref={menuRef}
          className="fixed z-[9999] bg-white rounded-lg shadow-2xl border border-gray-200 py-1 min-w-[13.75rem] max-w-[17.5rem] animate-in fade-in duration-200"
          style={{
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
          }}
        >
          <div className="py-1" role="menu">
            {enrollments.find(e => e._id === showActionsMenu)?.status === 'enrolled' && (
              <>
                <button
                  onClick={() => {
                    const enrollment = enrollments.find(e => e._id === showActionsMenu);
                    if (enrollment) endTraining(enrollment, 'completed');
                  }}
                  disabled={actionLoading}
                  className="flex items-center w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50"
                  role="menuitem"
                >
                  <CheckCircle className="w-4 h-4 mr-3 text-green-500 flex-shrink-0" />
                  <span>Mark as Completed</span>
                </button>
                {canEnroll && (
                  <>
                    <button
                      onClick={() => {
                        const enrollment = enrollments.find(e => e._id === showActionsMenu);
                        if (enrollment) endTraining(enrollment, 'discontinued');
                      }}
                      disabled={actionLoading}
                      className="flex items-center w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50"
                      role="menuitem"
                    >
                      <UserMinus className="w-4 h-4 mr-3 text-orange-500 flex-shrink-0" />
                      <span>Discontinued (student stopped)</span>
                    </button>
                    <button
                      onClick={() => {
                        const enrollment = enrollments.find(e => e._id === showActionsMenu);
                        if (enrollment) endTraining(enrollment, 'terminated');
                      }}
                      disabled={actionLoading}
                      className="flex items-center w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50"
                      role="menuitem"
                    >
                      <XCircle className="w-4 h-4 mr-3 text-red-500 flex-shrink-0" />
                      <span>Terminated (by the college)</span>
                    </button>
                  </>
                )}
              </>
            )}
            
            {canEnroll && onChangeFee && enrollments.find(e => e._id === showActionsMenu)?.fee && (
              <button
                onClick={() => {
                  onChangeFee(enrollments.find(e => e._id === showActionsMenu));
                  setShowActionsMenu(null);
                }}
                className="flex items-center w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                role="menuitem"
              >
                <Wallet className="w-4 h-4 mr-3 text-purple-500 flex-shrink-0" />
                <span>Change fee</span>
              </button>
            )}

            {canEnroll && ['completed', 'dropped'].includes(enrollments.find(e => e._id === showActionsMenu)?.status) && (
              <button
                onClick={() => {
                  const enrollment = enrollments.find(e => e._id === showActionsMenu);
                  endTraining(enrollment, enrollment.status === 'completed' ? 'completed' : enrollment.leftReason || 'discontinued');
                }}
                className="flex items-center w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                role="menuitem"
              >
                <CalendarDays className="w-4 h-4 mr-3 text-gray-500 flex-shrink-0" />
                <span>Change date</span>
              </button>
            )}

            {canEnroll && enrollments.find(e => e._id === showActionsMenu)?.status !== 'enrolled' && (
              <button
                onClick={() => {
                  const enrollment = enrollments.find(e => e._id === showActionsMenu);
                  if (enrollment) handleStatusChange(enrollment, 'enrolled');
                }}
                disabled={actionLoading}
                className="flex items-center w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50"
                role="menuitem"
              >
                <RefreshCw className="w-4 h-4 mr-3 text-blue-500 flex-shrink-0" />
                <span>Re-enroll Student</span>
              </button>
            )}
            
          </div>
        </div>
      )}
    </div>
  );
};

export default EnrollmentTable;