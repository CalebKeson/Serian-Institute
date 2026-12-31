// src/components/Courses/EditCourse.jsx
import React, { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router';
import { courseAPI } from '../../services/courseAPI';
import { PAGE } from '../../utils/feesStyles';
import { useSection } from '../../utils/useSection';
import { FormOutline, NotFound } from '../Common/PageKit';
import { PageHeader } from '../Fees/FeesKit';
import CourseForm from './CourseForm';

const EditCourse = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: course, failed } = useSection(useCallback(async () => (await courseAPI.getCourse(id)).data.data, [id]));

  if (failed) return <NotFound title="This course could not be opened" to="/courses" linkText="Back to courses" />;
  if (course?._id !== id) {
    return (
      <div className={PAGE}>
        <PageHeader title="Edit course" onBack={() => navigate(`/courses/${id}`)} />
        <FormOutline sections={[4]} />
      </div>
    );
  }
  return <CourseForm key={course._id} course={course} />;
};

export default EditCourse;
