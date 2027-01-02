// src/components/Profile/RoleCard.jsx
// A student's or an instructor's courses, on their own profile.

import React from 'react';
import { formatDay } from '../../utils/formatDay';
import { getEnrollmentBadge } from '../../utils/statusBadges';
import { Badge, Card, Facts } from '../Common/PageKit';

const Courses = ({ empty, children }) => (children.length
  ? <ul className="mt-5 border-t border-gray-100 divide-y divide-gray-100">{children}</ul>
  : <p className="mt-5 text-sm text-gray-500">{empty}</p>);

const RoleCard = ({ role, data }) => (role === 'student' ? (
  <Card title="My courses">
    <Facts columns="grid-cols-2" items={[['Attending', data.activeEnrollmentsCount], ['Completed', data.completedEnrollmentsCount]]} />
    <Courses empty="You are not on a course yet.">
      {data.enrollments.map(({ courseId, courseName, admissionNumber, status, enrollmentDate }) => (
        <li key={courseId || admissionNumber} className="py-3 last:pb-0">
          <div className="flex items-start justify-between gap-3">
            <span className="min-w-0 text-sm font-medium text-gray-900 break-words">{courseName}</span>
            <Badge {...getEnrollmentBadge({ status })} />
          </div>
          <p className="mt-0.5 text-xs text-gray-500">{admissionNumber} · since {formatDay(enrollmentDate)}</p>
        </li>
      ))}
    </Courses>
  </Card>
) : (
  <Card title="My work">
    <Facts
      columns="grid-cols-2"
      items={[['Employee number', data.employeeId], ['Department', data.department], ['Job', data.designation], ['Courses', `${data.currentWorkload} of ${data.maxWorkload}`]]}
    />
    <Courses empty="You have no courses right now.">
      {data.courses.map(({ courseId, name, courseCode, enrolledCount }) => (
        <li key={courseId} className="py-3 last:pb-0">
          <p className="text-sm font-medium text-gray-900 break-words">{name}</p>
          <p className="mt-0.5 text-xs text-gray-500">{courseCode} · {enrolledCount} student{enrolledCount === 1 ? '' : 's'}</p>
        </li>
      ))}
    </Courses>
  </Card>
));

export default RoleCard;
