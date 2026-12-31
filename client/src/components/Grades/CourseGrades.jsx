// src/components/Grades/CourseGrades.jsx
// A course's grades: the list, where they are added, changed and published, or
// what they add up to.

import React, { useCallback, useState } from 'react';
import { Plus, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../services/courseListAPI';
import { gradeAPI } from '../../services/gradeAPI';
import { useAuthStore } from '../../stores/authStore';
import { getAdmissionNumber } from '../../utils/admissionNumber';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { nameType, nameYear } from '../../utils/grades';
import { useSection } from '../../utils/useSection';
import { ConfirmDelete } from '../Common/PageKit';
import ExportButtons from '../Fees/ExportButtons';
import { LoadFailed, PageOutline } from '../Fees/FeesKit';
import GradeEntryModal from './GradeEntryModal';
import GradeStatistics from './GradeStatistics';
import GradeTable from './GradeTable';

const COLUMNS = [
  { header: 'Admission Number', accessor: 'admissionNumber', width: 20 },
  { header: 'Name', accessor: 'student.user.name', width: 24 },
  { header: 'Assessment', accessor: 'assessmentName', width: 24 },
  { header: 'Type', accessor: 'type', width: 16 },
  { header: 'Score', accessor: 'score', width: 10 },
  { header: 'Out Of', accessor: 'maxScore', width: 10 },
  { header: 'Percentage', accessor: 'percentage', width: 12, type: 'percentage' },
  { header: 'Grade', accessor: 'letterGrade', width: 10 },
  { header: 'Term', accessor: 'term', width: 12 },
  { header: 'Year', accessor: 'year', width: 14 },
  { header: 'Date', accessor: 'assessmentDate', width: 14, type: 'date' },
  { header: 'Published', accessor: 'published', width: 12 },
  { header: 'Comments', accessor: 'comments', width: 28, optional: true }
];

/** `students` are those a grade can be given to */
const CourseGrades = ({ course, students, attempt, isStatistics }) => {
  const user = useAuthStore(s => s.user);
  const isTeaching = ['admin', 'instructor'].includes(user?.role);
  const [editing, setEditing] = useState(null); // { grade }, with no grade when adding one
  const [deleting, setDeleting] = useState(null);
  const [selected, setSelected] = useState([]);
  const [isBusy, setIsBusy] = useState(false);
  const { data, failed, reload } = useSection(useCallback(
    async () => ({ courseId: course._id, attempt, grades: (await gradeAPI.getCourseGrades(course._id)).data.data }),
    [course._id, attempt]
  ));

  if (failed) return <LoadFailed onRetry={reload}>The grades could not be loaded.</LoadFailed>;
  // While another course loads, the last one's grades must not stay on screen
  if (data?.courseId !== course._id) return <PageOutline label="the grades" />;
  const { grades } = data;
  if (isStatistics) return <GradeStatistics grades={grades} showStudents={user?.role !== 'student'} />;

  const run = async (request, message) => {
    setIsBusy(true);
    try {
      await request();
      toast.success(message);
      setDeleting(null);
      setSelected([]);
      reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };
  const publish = () => run(
    () => gradeAPI.publishGrades(course._id, selected),
    selected.length === 1 ? '1 grade published' : `${selected.length} grades published`
  );
  // Instructors can change only the grades they gave
  const canChange = (grade) => user?.role === 'admin' || (isTeaching && grade.gradedBy?._id === user?._id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-end gap-2">
        {selected.length > 0 && (
          <button type="button" onClick={publish} disabled={isBusy} className={SECONDARY}>
            <Send className="w-4 h-4 mr-2" />Publish {selected.length}
          </button>
        )}
        <ExportButtons
          data={grades.map(grade => ({
            ...grade, admissionNumber: getAdmissionNumber(grade.student, grade.course), type: nameType(grade.assessmentType),
            year: nameYear(grade.academicYear), published: grade.isPublished ? 'Yes' : 'No'
          }))}
          config={{ title: `${course.name} (${course.courseCode}) - Grades`, columns: COLUMNS }} filename={`${course.courseCode}_grades`} disabled={!grades.length}
        />
        {isTeaching && <button type="button" onClick={() => setEditing({})} className={PRIMARY}><Plus className="w-4 h-4 mr-2" />Add grade</button>}
      </div>
      <GradeTable
        grades={grades} showStudent showDrafts={user?.role !== 'student'} canChange={canChange} onEdit={grade => setEditing({ grade })} onDelete={setDeleting}
        {...(isTeaching && { selected, onSelect: setSelected })}
      />
      {editing && (
        <GradeEntryModal
          grade={editing.grade} courseId={course._id} students={students} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}
      {deleting && (
        <ConfirmDelete title="Delete grade" onCancel={() => setDeleting(null)} onConfirm={() => run(() => gradeAPI.deleteGrade(deleting._id), 'Grade deleted')} isBusy={isBusy}>
          <p>Delete <strong>{deleting.assessmentName}</strong> for <strong>{deleting.student?.user?.name}</strong>? This cannot be undone.</p>
        </ConfirmDelete>
      )}
    </div>
  );
};

export default CourseGrades;
