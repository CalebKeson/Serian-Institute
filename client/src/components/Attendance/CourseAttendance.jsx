// src/components/Attendance/CourseAttendance.jsx
// One course's attendance: marking a day, and a report over a period.

import React, { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { CheckCheck, ChevronLeft, ChevronRight, Edit, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { attendanceAPI } from '../../services/attendanceAPI';
import { courseAPI } from '../../services/courseAPI';
import { getErrorMessage } from '../../services/courseListAPI';
import { getAdmissionNumber } from '../../utils/admissionNumber';
import { CHOICES, countMarks, getClassStart, getLateness, getRate } from '../../utils/attendance';
import { LONG_DAY, addDays, getToday, nameDay, nameTime } from '../../utils/days';
import { ICON_BUTTON, INPUT, PAGE, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { usePages } from '../../utils/usePages';
import { useSection } from '../../utils/useSection';
import { Badge, Card, Empty, Figures, NotFound, ProfileOutline, Tabs } from '../Common/PageKit';
import Figure from '../Dashboard/Figure';
import ExportButtons from '../Fees/ExportButtons';
import { LoadFailed, PageHeader, Pager, Person, RefreshButton, RowsOutline } from '../Fees/FeesKit';
import AttendanceDialog from './AttendanceDialog';
import AttendanceReport from './AttendanceReport';

// What the days of a class, such as "Monday, Wednesday", say about a date
const isClassDay = (schedule, day) => !schedule?.days?.length || schedule.days.includes(nameDay(day, { weekday: 'long' }));

const describe = (record, classStart) => [
  record.status === 'late' && record.checkInTime && [`Arrived ${nameTime(record.checkInTime)}`, getLateness(record.checkInTime, classStart)].filter(Boolean).join(', '),
  record.status === 'excused' && record.excusedReason,
  record.notes
].filter(Boolean).join(' · ');

const MarkButtons = ({ record, onMark, isBusy }) => (
  <div role="group" aria-label={`Attendance of ${record.student.user?.name}`} className="grid grid-cols-4 gap-1 w-full sm:w-auto">
    {CHOICES.map(choice => {
      const Icon = choice.icon;
      const isChosen = record.status === choice.key;
      return (
        <button
          key={choice.key} type="button" aria-pressed={isChosen} disabled={isBusy} onClick={() => onMark(record, choice.key)}
          className={`h-9 px-2 sm:px-2.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1 disabled:cursor-wait ${
            isChosen ? `${choice.badge} border-current` : 'bg-white border-gray-200 text-gray-600 hover:border-gray-400'}`}
        >
          <Icon className="w-3.5 h-3.5 hidden min-[26rem]:block" />{choice.label}
        </button>
      );
    })}
  </div>
);

const Day = ({ course, attempt }) => {
  const today = getToday();
  const [date, setDate] = useState(today);
  const [dialog, setDialog] = useState(null); // { record, status }
  const [isBusy, setIsBusy] = useState(false);
  const classStart = getClassStart(course.schedule);

  const load = useCallback(
    async () => ({ date, attempt, records: (await attendanceAPI.getCourseDay(course._id, date)).data.data }),
    [course._id, date, attempt]
  );
  const { data, failed, reload } = useSection(load);
  // Another day's marks must not be shown under this date
  const isReady = data?.date === date;
  const records = isReady
    ? [...data.records].sort((a, b) => (a.student.user?.name || '').localeCompare(b.student.user?.name || ''))
    : [];
  const { shown, pager } = usePages(records);
  const counts = countMarks(records);
  const unmarked = records.filter(record => !record.status);

  const run = async (request, message) => {
    setIsBusy(true);
    try {
      const { data: answer } = await request();
      const problem = answer.data?.errors?.[0];
      if (problem) toast.error(problem);
      else toast.success(message);
      reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };

  // Late needs a time and excused needs a reason
  const mark = (record, status) => {
    if (['late', 'excused'].includes(status)) return setDialog({ record, status });
    if (record.status === status) return undefined;
    const details = { date, status, notes: record.notes || '' };
    return run(
      () => (record._id ? attendanceAPI.updateMark(record._id, details) : attendanceAPI.mark(record.student._id, course._id, details)),
      `${record.student.user?.name} marked ${status}`
    );
  };
  const markRest = () => run(
    () => attendanceAPI.markMany(course._id, date, unmarked.map(({ student }) => ({ studentId: student._id, status: 'present' }))),
    `${unmarked.length} marked present`
  );

  const exportConfig = {
    title: `${course.name} (${course.courseCode}) - Attendance`,
    columns: [
      { header: 'Admission Number', accessor: 'admissionNumber', width: 20 },
      { header: 'Name', accessor: 'name', width: 26 },
      { header: 'Attendance', accessor: 'mark', width: 14 },
      { header: 'Arrived', accessor: 'arrived', width: 12 },
      { header: 'Reason', accessor: 'reason', width: 24 },
      { header: 'Note', accessor: 'notes', width: 28 }
    ]
  };
  const exportRows = records.map(record => ({
    admissionNumber: getAdmissionNumber(record.student, course._id),
    name: record.student.user?.name,
    mark: CHOICES.find(({ key }) => key === record.status)?.label || 'Not marked',
    arrived: record.status === 'late' ? nameTime(record.checkInTime) : '',
    reason: record.status === 'excused' ? record.excusedReason : '',
    notes: record.notes
  }));

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setDate(addDays(date, -1))} aria-label="Day before" title="Day before" className={ICON_BUTTON}><ChevronLeft className="w-5 h-5" /></button>
        <input
          type="date" aria-label="Day" value={date} max={today} onChange={event => event.target.value && setDate(event.target.value)}
          className={`${INPUT} !w-auto`}
        />
        <button type="button" onClick={() => setDate(addDays(date, 1))} disabled={date >= today} aria-label="Day after" title="Day after" className={ICON_BUTTON}><ChevronRight className="w-5 h-5" /></button>
        {date !== today && <button type="button" onClick={() => setDate(today)} className={SECONDARY}>Today</button>}
        <div className="sm:ml-auto">
          <ExportButtons data={exportRows} config={exportConfig} filename={`${course.courseCode}_attendance_${date}`} period={nameDay(date)} disabled={!records.length} />
        </div>
      </div>

      <Figures count={5}>
        <Figure
          isMain icon={Users} label="Marked" value={`${counts.total} of ${records.length}`} isReady={isReady} failed={failed}
          note={counts.total ? `${getRate(counts)}% present or excused` : 'Nobody marked yet'}
        />
        {CHOICES.map(({ key, label, icon, badge }) => (
          <Figure key={key} icon={icon} color={badge} label={label} value={counts[key]} note={counts[key] === 1 ? 'student' : 'students'} isReady={isReady} failed={failed} />
        ))}
      </Figures>

      {failed ? <LoadFailed onRetry={reload}>The attendance could not be loaded.</LoadFailed> : (
        <Card
          title={nameDay(date, LONG_DAY)} isFlush
          note={isClassDay(course.schedule, date)
            ? [course.schedule?.time, course.schedule?.room].filter(Boolean).join(' · ')
            : `Not a class day. This class meets on ${course.schedule.days.join(', ')}.`}
          action={unmarked.length > 0 && (
            <button type="button" onClick={markRest} disabled={isBusy} className={PRIMARY}>
              <CheckCheck className="w-4 h-4 mr-2" />{counts.total ? 'Mark the rest present' : 'Mark everyone present'}
            </button>
          )}
        >
          {!isReady ? <div role="status"><span className="sr-only">Loading</span><RowsOutline /></div> : records.length ? (
            <>
              <ul className="border-t border-gray-100 divide-y divide-gray-100">
                {shown.map(record => {
                  const details = describe(record, classStart);
                  return (
                    <li key={record.student._id} className="px-5 py-3 flex flex-col lg:flex-row lg:items-center gap-x-5 gap-y-3">
                      <div className="min-w-0 lg:flex-1">
                        <Link to={`/students/${record.student._id}`} className="block hover:underline">
                          <Person name={record.student.user?.name} note={getAdmissionNumber(record.student, course._id)} />
                        </Link>
                      </div>
                      <div className="min-w-0 lg:flex-1 text-sm empty:hidden lg:empty:block">
                        {details && <p className="text-gray-700 break-words">{details}</p>}
                        {!record.status && <Badge label="Not marked" color="bg-gray-100 text-gray-700" />}
                        {record.markedBy?.name && <p className="text-xs text-gray-500">Marked by {record.markedBy.name}</p>}
                      </div>
                      <div className="flex items-center gap-1">
                        <MarkButtons record={record} onMark={mark} isBusy={isBusy} />
                        <button
                          type="button" onClick={() => setDialog({ record })} disabled={isBusy} title="Add a note"
                          aria-label={`Add a note for ${record.student.user?.name}`} className={`${ICON_BUTTON} flex-shrink-0`}
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <Pager {...pager} />
            </>
          ) : <Empty icon={Users} title="Nobody to mark">No student is training on this course now, and nobody was marked on this day.</Empty>}
        </Card>
      )}

      {dialog && (
        <AttendanceDialog
          {...dialog} date={date} courseId={course._id} classStart={classStart} onClose={() => setDialog(null)}
          onSaved={() => { setDialog(null); reload(); }}
        />
      )}
    </>
  );
};

const CourseAttendance = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('day');
  const [attempt, setAttempt] = useState(0);
  const { data: course, failed, loading } = useSection(useCallback(async () => (await courseAPI.getCourse(id)).data.data, [id]));
  const goBack = () => navigate('/attendance');

  if (failed) return <NotFound title="This course could not be opened" to="/attendance" linkText="Back to attendance" />;
  if (course?._id !== id) return <ProfileOutline title="Attendance" onBack={goBack} />;

  return (
    <div className={PAGE}>
      <PageHeader title="Attendance" note={`${course.name} · ${course.courseCode}`} onBack={goBack}>
        <RefreshButton onClick={() => setAttempt(count => count + 1)} isLoading={loading} />
        <Link to={`/courses/${id}`} className={SECONDARY}>See the course</Link>
      </PageHeader>
      <Tabs label="Parts of the attendance" tabs={[['day', 'Mark a day'], ['report', 'Report']]} active={tab} onChange={setTab} />
      {tab === 'day' ? <Day course={course} attempt={attempt} /> : <AttendanceReport key={attempt} course={course} />}
    </div>
  );
};

export default CourseAttendance;
