// src/components/Courses/EditCourse.jsx
import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import CourseForm from "./CourseForm";
import { FormSkeleton } from "../CourseList/LoadingSkeletons";
import { courseAPI } from "../../services/courseAPI";
import { getErrorMessage } from "../../services/courseListAPI";

const EditCourse = () => {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setCourse(null);
    setError("");
    courseAPI
      .getCourse(id)
      .then(({ data }) => !cancelled && setCourse(data.data))
      .catch((e) => !cancelled && setError(getErrorMessage(e)));
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return (
      <div className="text-gray-700">
        <p className="mb-3">{error}</p>
        <Link to="/courses" className="text-purple-700 font-medium hover:underline">
          Back to courses
        </Link>
      </div>
    );
  }
  if (!course) {
    return (
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Edit Course</h1>
        <FormSkeleton sections={[3, 6]} />
      </div>
    );
  }

  return <CourseForm key={course._id} course={course} />;
};

export default EditCourse;
