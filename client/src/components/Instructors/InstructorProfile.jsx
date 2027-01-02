// src/components/Instructors/InstructorProfile.jsx
// One instructor: their details, qualifications, courses and salary.

import React, { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Banknote, BookOpen, CalendarDays, Edit, Plus, Wallet } from 'lucide-react';
import { instructorAPI } from '../../services/instructorAPI';
import { useAuthStore } from '../../stores/authStore';
import { formatCurrency } from '../../utils/feeFormatter';
import { PAGE, PRIMARY, SECONDARY, TABLE, TD, TH } from '../../utils/feesStyles';
import { formatDay } from '../../utils/formatDay';
import { getCourseStatus, getInstructorStatus, getSalaryStatus, getTeachingStatus, nameMonth } from '../../utils/statusBadges';
import { usePages } from '../../utils/usePages';
import { useSection } from '../../utils/useSection';
import { Badge, Card, Empty, Facts, Figures, NotFound, ProfileOutline, Tabs } from '../Common/PageKit';
import Figure from '../Dashboard/Figure';
import { PageHeader, Pager, RefreshButton } from '../Fees/FeesKit';
import AssignCourseModal from './AssignCourseModal';
import SalaryPaymentModal from './SalaryPaymentModal';

const GENDERS = { male: 'Male', female: 'Female', other: 'Other' };
const EMPLOYMENT = { 'full-time': 'Full time', 'part-time': 'Part time', contract: 'Contract', visiting: 'Visiting' };
const YEAR = 365.25 * 24 * 60 * 60 * 1000;

const loadInstructor = async (id) => {
  const [instructor, courses] = await Promise.all([instructorAPI.getInstructor(id), instructorAPI.getInstructorCourses(id)]);
  return { instructor: instructor.data.data, courses: courses.data.data };
};

const describeService = (hireDate) => {
  const years = Math.floor((Date.now() - new Date(hireDate)) / YEAR);
  return years < 1 ? 'Less than a year' : `${years} ${years === 1 ? 'year' : 'years'} of service`;
};

const Chips = ({ items }) => (
  <ul className="flex flex-wrap gap-2">
    {items.map(item => <li key={item} className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-sm">{item}</li>)}
  </ul>
);

const Overview = ({ instructor }) => {
  const { address = {}, emergencyContact: contact = {}, benefits = [] } = instructor;
  const place = [address.street, address.city, [address.state, address.zipCode].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return (
    <div className="grid lg:grid-cols-2 gap-5 items-start">
      <Card title="Work">
        <Facts
          items={[
            ['Department', instructor.department],
            ['Job title', instructor.designation],
            ['Specialization', instructor.specialization],
            ['Employment type', EMPLOYMENT[instructor.employmentType]],
            ['Hire date', formatDay(instructor.hireDate)],
            ['Instructor since', formatDay(instructor.instructorSince)],
            ['Supervisor', instructor.supervisor?.name || 'None'],
            ...(instructor.contractEndDate ? [['Contract ends', formatDay(instructor.contractEndDate)]] : [])
          ]}
        />
      </Card>
      <Card title="Contact">
        <Facts
          items={[
            ['Work email', instructor.user?.email],
            ['Personal email', instructor.personalEmail],
            ['Phone number', instructor.phone],
            ['Gender', GENDERS[instructor.gender]],
            ['Date of birth', formatDay(instructor.dateOfBirth)],
            ...(place ? [['Address', place]] : [])
          ]}
        />
      </Card>
      {contact.name && (
        <Card title="Emergency contact">
          <Facts items={[['Name', contact.name], ['Relationship', contact.relationship], ['Phone number', contact.phone]]} />
        </Card>
      )}
      {benefits.length > 0 && <Card title="Benefits"><Chips items={benefits} /></Card>}
    </div>
  );
};

const Listed = ({ title, items, empty }) => (
  <Card title={title}>
    {items.length ? (
      <ul className="space-y-4 text-sm">
        {items.map(({ id, name, details }) => (
          <li key={id}>
            <p className="font-medium text-gray-900">{name}</p>
            <p className="text-gray-600">{details.filter(Boolean).join(' · ')}</p>
          </li>
        ))}
      </ul>
    ) : <p className="text-sm text-gray-500">{empty}</p>}
  </Card>
);

const Qualifications = ({ instructor: { qualifications = [], certifications = [], expertise = [] } }) => (
  <div className="grid lg:grid-cols-2 gap-5 items-start">
    <Listed
      title="Qualifications" empty="No qualifications recorded."
      items={qualifications.map(item => ({ id: item._id, name: item.degree, details: [item.institution, item.year, item.grade && `Grade ${item.grade}`] }))}
    />
    <Listed
      title="Certifications" empty="No certifications recorded."
      items={certifications.map(item => ({
        id: item._id, name: item.name, details: [item.issuingBody, item.year, item.expiryDate && `Expires ${formatDay(item.expiryDate)}`]
      }))}
    />
    {expertise.length > 0 && <Card title="Areas of expertise"><Chips items={expertise} /></Card>}
  </div>
);

const Head = ({ titles }) => (
  <thead className="border-y border-gray-100 bg-gray-50">
    <tr>{titles.map((title, i) => <th key={title} scope="col" className={`${TH} ${i ? '' : 'pl-5'}`}>{title}</th>)}</tr>
  </thead>
);

const Courses = ({ courses, assignButton }) => {
  const { shown, pager } = usePages(courses);
  return (
    <Card title="Courses" action={assignButton} isFlush>
      {courses.length ? (
        <>
          <div className="relative overflow-x-auto">
            <table className={TABLE}>
              <Head titles={['Course', 'Intake', 'Students now', 'Status']} />
              <tbody className="divide-y divide-gray-100">
                {shown.map(course => (
                  <tr key={course._id} className="hover:bg-gray-50">
                    <td className={`${TD} pl-5 min-w-48`}>
                      <Link to={`/courses/${course._id}`} className="font-medium text-gray-900 hover:text-blue-700 hover:underline">{course.name}</Link>
                      <span className="block text-xs text-gray-500">{course.courseCode}</span>
                    </td>
                    <td className={`${TD} text-gray-700 whitespace-nowrap`}>{course.intakeMonth} {course.intakeYear}</td>
                    <td className={`${TD} text-gray-700`}>{course.enrolledCount}</td>
                    <td className={TD}><Badge {...getCourseStatus(course.status)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager {...pager} />
        </>
      ) : <Empty icon={BookOpen} title="No courses yet">Courses they teach appear here.</Empty>}
    </Card>
  );
};

const Salary = ({ instructor, payButton }) => {
  const { bankAccount: bank, salaryPayments = [] } = instructor;
  const { shown, pager } = usePages([...salaryPayments].reverse());
  return (
    <div className="space-y-5">
      <Card title="Salary payments" action={payButton} isFlush>
        {salaryPayments.length ? (
          <>
            <div className="relative overflow-x-auto">
              <table className={TABLE}>
                <Head titles={['Paid on', 'For', 'Amount', 'Paid by', 'Reference', 'Notes']} />
                <tbody className="divide-y divide-gray-100">
                  {shown.map(payment => (
                    <tr key={payment._id} className="hover:bg-gray-50 text-gray-700">
                      <td className={`${TD} pl-5 whitespace-nowrap`}>{formatDay(payment.paymentDate)}</td>
                      <td className={`${TD} whitespace-nowrap`}>{payment.paidForMonth}</td>
                      <td className={`${TD} whitespace-nowrap font-medium text-gray-900`}>{formatCurrency(payment.amount)}</td>
                      <td className={`${TD} whitespace-nowrap`}>{payment.paymentMethod}</td>
                      <td className={TD}>{payment.transactionReference || '–'}</td>
                      <td className={TD}>{payment.notes || '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager {...pager} />
          </>
        ) : <Empty icon={Banknote} title="No salary payments yet">Payments you record appear here.</Empty>}
      </Card>
      {bank?.bankName && (
        <Card title="Bank account">
          <Facts
            columns="sm:grid-cols-2 xl:grid-cols-4"
            items={[['Bank', bank.bankName], ['Account number', bank.accountNumber], ['Account name', bank.accountName || instructor.user?.name], ['Branch', bank.branch]]}
          />
        </Card>
      )}
    </div>
  );
};

const InstructorProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isAdmin = useAuthStore(s => s.user?.role) === 'admin';
  const [tab, setTab] = useState('overview');
  const [open, setOpen] = useState(null); // 'salary' or 'course'
  const { data, failed, loading, reload } = useSection(useCallback(() => loadInstructor(id), [id]));
  const goBack = () => navigate('/instructors');

  if (failed) return <NotFound title="This instructor could not be opened" to="/instructors" linkText="Back to instructors" />;
  // While another instructor loads, the last one must not stay on screen
  if (data?.instructor._id !== id) return <ProfileOutline title="Instructor" onBack={goBack} />;

  const { instructor, courses } = data;
  const { currentWorkload = 0, maxWorkload } = instructor;
  const paid = (instructor.salaryPayments || []).reduce((sum, payment) => sum + payment.amount, 0);
  const close = () => setOpen(null);

  return (
    <div className={PAGE}>
      <PageHeader
        title={instructor.user?.name || 'Instructor'} onBack={goBack}
        note={(
          <span className="flex flex-wrap items-center gap-2">
            {instructor.employeeId}
            <Badge {...getInstructorStatus(instructor.status)} />
            {instructor.status === 'active' && <Badge {...getTeachingStatus(instructor.teachingStatus)} />}
          </span>
        )}
      >
        <RefreshButton onClick={reload} isLoading={loading} />
        {isAdmin && <Link to={`/instructors/edit/${id}`} className={PRIMARY}><Edit className="w-4 h-4 mr-2" />Edit</Link>}
      </PageHeader>

      <Figures count={4}>
        <Figure icon={BookOpen} color="bg-blue-50 text-blue-700" label="Active courses" value={`${currentWorkload} of ${maxWorkload}`} note={currentWorkload < maxWorkload ? `Can take ${maxWorkload - currentWorkload} more` : 'Fully assigned'} />
        <Figure
          icon={Wallet} color="bg-violet-50 text-violet-700" label="Monthly salary" value={instructor.salary ? formatCurrency(instructor.salary) : 'Not set'}
          note={instructor.salary ? `${getSalaryStatus(instructor).label} for ${nameMonth()}` : isAdmin ? 'Add it with Edit' : 'Not recorded'}
        />
        <Figure icon={Banknote} color="bg-emerald-50 text-emerald-700" label="Salary paid" value={formatCurrency(paid)} note={paid ? `Last on ${formatDay(instructor.lastSalaryPaidDate)}` : 'Nothing recorded'} />
        <Figure icon={CalendarDays} color="bg-gray-100 text-gray-600" label="Hired" value={formatDay(instructor.hireDate, '–')} note={describeService(instructor.hireDate)} />
      </Figures>

      <Tabs
        label="Parts of the profile" active={tab} onChange={setTab}
        tabs={[['overview', 'Overview'], ['qualifications', 'Qualifications'], ['courses', `Courses ${courses.length}`], ['salary', 'Salary']]}
      />
      {tab === 'overview' && <Overview instructor={instructor} />}
      {tab === 'qualifications' && <Qualifications instructor={instructor} />}
      {tab === 'courses' && (
        <Courses
          courses={courses}
          assignButton={isAdmin && <button type="button" onClick={() => setOpen('course')} className={SECONDARY}><Plus className="w-4 h-4 mr-2" />Assign a course</button>}
        />
      )}
      {tab === 'salary' && (
        <Salary
          instructor={instructor}
          payButton={isAdmin && <button type="button" onClick={() => setOpen('salary')} className={SECONDARY}><Plus className="w-4 h-4 mr-2" />Record payment</button>}
        />
      )}

      {open === 'salary' && <SalaryPaymentModal instructor={instructor} onClose={close} onSuccess={reload} />}
      {open === 'course' && <AssignCourseModal instructor={instructor} onClose={close} onSuccess={reload} />}
    </div>
  );
};

export default InstructorProfile;
