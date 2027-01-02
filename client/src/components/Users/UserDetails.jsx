// src/components/Users/UserDetails.jsx
// A window with one user's account, and the way to their profile.

import React, { useCallback } from 'react';
import { Link } from 'react-router';
import { userAPI } from '../../services/userAPI';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { formatDay } from '../../utils/formatDay';
import { getActive } from '../../utils/money';
import { useSection } from '../../utils/useSection';
import { getRole, getRoleBadge } from '../../utils/users';
import { Badge, Dialog, Facts } from '../Common/PageKit';
import { RowsOutline } from '../Fees/FeesKit';

const PROFILES = {
  student: ({ studentInfo }) => studentInfo && { to: `/students/${studentInfo._id}`, label: 'Admission number', number: studentInfo.admissionNumber, phone: studentInfo.phone },
  instructor: ({ instructorInfo }) => instructorInfo && { to: `/instructors/${instructorInfo._id}`, label: 'Employee number', number: instructorInfo.employeeId, phone: instructorInfo.phone }
};

/** `user` is the row from the list. The rest is loaded here. */
const UserDetails = ({ user, onClose, onEdit }) => {
  const { data, failed, reload } = useSection(useCallback(async () => (await userAPI.getUser(user._id)).data.data, [user._id]));
  const profile = data && PROFILES[user.role]?.(data);
  const isMissing = data && PROFILES[user.role] && !profile;

  return (
    <Dialog
      title={user.name} width="max-w-lg" onClose={onClose}
      note={<span className="mt-1 flex gap-1"><Badge {...getRoleBadge(user.role)} /><Badge {...getActive(user.isActive)} /></span>}
      footer={(
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Close</button>
          <button type="button" onClick={onEdit} className={profile ? SECONDARY : PRIMARY}>Change</button>
          {profile && <Link to={profile.to} className={PRIMARY}>Open {user.role} profile</Link>}
        </>
      )}
    >
      {failed ? (
        <p className="text-sm text-gray-700">
          The details could not be loaded. <button type="button" onClick={reload} className="font-medium text-blue-600 hover:underline">Try again</button>
        </p>
      ) : !data ? <RowsOutline rows={2} /> : (
        <>
          <Facts
            items={[
              ['Email', data.email || 'None, so they cannot sign in'], ['Phone', data.phone || profile?.phone],
              ['Can do', getRole(user.role).note], ['Added', formatDay(data.createdAt)],
              ...(profile ? [[profile.label, profile.number]] : [])
            ]}
          />
          {isMissing && (
            <p className="mt-5 text-sm text-orange-700">
              This login has no {user.role} profile. Delete it, then add the person again from the {user.role === 'student' ? 'Students' : 'Instructors'} page.
            </p>
          )}
        </>
      )}
    </Dialog>
  );
};

export default UserDetails;
