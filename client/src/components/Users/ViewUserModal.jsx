// src/components/Users/ViewUserModal.jsx
// Read-only account details, with a link to the student or instructor profile.

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { X, AlertCircle, ArrowRight, Edit } from 'lucide-react';
import { userAPI } from '../../services/userAPI';

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    : 'Not set';

const capitalize = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : 'Not set');

const getProfile = (user) => {
  if (user.role === 'student') {
    return {
      label: 'student',
      idLabel: 'Admission No.',
      id: user.studentInfo?.admissionNumber,
      path: user.studentInfo && `/students/${user.studentInfo._id}`,
      phone: user.studentInfo?.phone
    };
  }
  if (user.role === 'instructor') {
    return {
      label: 'instructor',
      idLabel: 'Employee ID',
      id: user.instructorInfo?.employeeId,
      path: user.instructorInfo && `/instructors/${user.instructorInfo._id}`,
      phone: user.instructorInfo?.phone
    };
  }
  return null;
};

const ViewUserModal = ({ userId, onClose, onEdit }) => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    userAPI
      .getUser(userId)
      .then((response) => {
        if (!ignore) setUser(response.data.data);
      })
      .catch((err) => {
        if (!ignore) setError(err.response?.data?.message || 'Could not load this user');
      });
    return () => {
      ignore = true;
    };
  }, [userId]);

  const profile = user && getProfile(user);

  const details = user && [
    ['Email', user.email],
    ['Phone', user.phone || profile?.phone || 'Not set'],
    ['Role', capitalize(user.role)],
    ['Status', user.isActive ? 'Active' : 'Inactive'],
    ['Joined', formatDate(user.createdAt)],
    ['Last updated', formatDate(user.updatedAt)],
    ...(profile?.path ? [[profile.idLabel, profile.id || 'Not set']] : [])
  ];

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="User details"
        className="bg-white rounded-xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">User Details</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {!user && !error && <p className="text-sm text-gray-500">Loading...</p>}

        {user && (
          <>
            <div className="flex items-center gap-4 mb-6">
              <div className="h-12 w-12 flex-shrink-0 bg-gradient-to-r from-purple-600 to-indigo-700 rounded-full flex items-center justify-center">
                <span className="text-white font-medium">{user.name?.charAt(0).toUpperCase() || '?'}</span>
              </div>
              <p className="text-lg font-semibold text-gray-900 break-words min-w-0">{user.name}</p>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {details.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-gray-500">{label}</dt>
                  <dd className="text-sm font-medium text-gray-900 break-words">{value}</dd>
                </div>
              ))}
            </dl>

            {profile && !profile.path && (
              <div className="mt-6 flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                <p className="text-sm text-amber-800">
                  This login has no {profile.label} profile. Delete it, then add the person again with
                  the Add {capitalize(profile.label)} form.
                </p>
              </div>
            )}
          </>
        )}

        <div className="flex flex-wrap justify-end gap-3 pt-4 mt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
          {user && (
            <button
              type="button"
              onClick={() => onEdit(user)}
              className="px-4 py-2.5 border border-purple-300 text-purple-700 rounded-lg hover:bg-purple-50 transition-colors flex items-center gap-2"
            >
              <Edit className="w-4 h-4" />
              Edit
            </button>
          )}
          {profile?.path && (
            <button
              type="button"
              onClick={() => navigate(profile.path)}
              className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-700 text-white rounded-lg hover:shadow-lg transition-all flex items-center gap-2"
            >
              Open {profile.label} profile
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ViewUserModal;
