// src/components/Instructors/AssignCourseModal.jsx
import React, { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { courseAPI } from '../../services/courseAPI';
import { useInstructorStore } from '../../stores/instructorStore';
import { getInstructorName } from '../../utils/courseInstructor';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { useSection } from '../../utils/useSection';
import { Dialog, TextField } from '../Common/PageKit';

const loadCourses = async () => (await courseAPI.getCourses({ status: 'active', limit: 100 })).data.data;

const AssignCourseModal = ({ instructor, onClose, onSuccess }) => {
  const updateInstructorWorkload = useInstructorStore(s => s.updateInstructorWorkload);
  const { data, failed } = useSection(useCallback(loadCourses, []));
  const [courseId, setCourseId] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const { currentWorkload = 0, maxWorkload = 5, assignedCourses = [] } = instructor;
  const isFull = currentWorkload >= maxWorkload;
  const courses = (data || []).filter(course => !assignedCourses.some(({ _id }) => _id === course._id));
  const chosen = courses.find(course => course._id === courseId);
  const taughtBy = chosen && getInstructorName(chosen);

  const handleAssign = async () => {
    setIsSaving(true);
    try {
      await courseAPI.updateCourse(courseId, { instructor: instructor.user._id });
      toast.success('Course assigned');
      await updateInstructorWorkload(instructor._id); // it says so if it fails
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || 'The course could not be assigned');
      setIsSaving(false);
    }
  };

  const hint = isFull ? 'They already have as many courses as they can take.'
    : failed ? 'The courses could not be loaded. Close this and try again.'
    : data && !courses.length ? 'There are no other active courses.'
    : taughtBy ? `${taughtBy} teaches this now and would be replaced.` : undefined;

  return (
    <Dialog
      title="Assign a course" onClose={onClose}
      note={`${instructor.user?.name} · ${currentWorkload} of ${maxWorkload} courses`}
      footer={(
        <>
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button type="button" onClick={handleAssign} disabled={!chosen || isFull || isSaving} className={PRIMARY}>{isSaving ? 'Saving…' : 'Assign course'}</button>
        </>
      )}
    >
      <TextField
        name="course" label="Active course" value={courseId} onChange={event => setCourseId(event.target.value)} disabled={isFull} hint={hint}
        options={[['', 'Choose a course…'], ...courses.map(course => [course._id, `${course.name}, ${course.intakeMonth} ${course.intakeYear} (${course.courseCode})`])]}
      />
    </Dialog>
  );
};

export default AssignCourseModal;
