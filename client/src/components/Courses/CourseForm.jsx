// src/components/Courses/CourseForm.jsx
// Opens a course from the course list for one intake, or edits that intake,
// in five steps. Everything typed is kept here while moving between steps.
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeft, ArrowRight, BookOpen, Check } from "lucide-react";
import toast from "react-hot-toast";
import { FormSkeleton } from "../CourseList/LoadingSkeletons";
import {
  CourseHeading,
  CourseStep,
  DetailsStep,
  FeesStep,
  PAST_INSTRUCTOR,
  ReviewStep,
  ScheduleStep,
} from "./CourseFormSteps";
import { courseAPI } from "../../services/courseAPI";
import { courseListAPI, getErrorMessage } from "../../services/courseListAPI";
import { useCourseStore } from "../../stores/courseStore";
import { hasIntakePassed } from "../../utils/pastRecords";

const STEPS = [
  "Course",
  "Fees and certification",
  "Details",
  "Instructor and schedule",
  "Review and save",
];
const LAST_STEP = STEPS.length - 1;

const emptyForm = () => ({
  courseType: "",
  listing: "",
  intakeMonth: "",
  intakeYear: String(new Date().getFullYear()),
  description: "",
  courseBreakdown: "",
  requirements: "",
  notes: "",
  workshopRequired: false,
  skillsLabRequired: false,
  instructor: "",
  instructorName: "",
  days: [],
  time: "",
  room: "",
  maxStudents: 20,
  status: "active",
});

const toForm = (course) => ({
  courseType: course.courseType,
  listing: course.listing,
  intakeMonth: course.intakeMonth,
  intakeYear: course.intakeYear,
  description: course.description || "",
  courseBreakdown: course.courseBreakdown || "",
  requirements: course.requirements || "",
  notes: course.notes || "",
  workshopRequired: Boolean(course.workshopRequired),
  skillsLabRequired: Boolean(course.skillsLabRequired),
  instructor: course.instructor?._id || (course.instructorName ? PAST_INSTRUCTOR : ""),
  instructorName: course.instructorName || "",
  days: course.schedule?.days || [],
  time: course.schedule?.time || "",
  room: course.schedule?.room || "",
  maxStudents: course.maxStudents,
  status: course.status,
});

// The details that a course list entry fills in
const detailsFromListing = (listing) => ({
  description: listing?.description || "",
  courseBreakdown: listing?.breakdown || "",
  requirements: listing?.requirements || "",
  notes: listing?.additionalInfo || "",
  workshopRequired: Boolean(listing?.workshopRequired),
  skillsLabRequired: Boolean(listing?.skillsLabRequired),
});

// The fixed facts, in one shape whether they come from the course list or the intake
const factsFromListing = (listing) => ({
  name: listing.displayName,
  code: listing.code,
  courseType: listing.courseType?.name,
  duration: listing.duration,
  certification: listing.certification?.name,
  minimumQualification: listing.minimumQualification,
  price: listing.totalFee,
  terms: listing.terms,
  termTotals: listing.termTotals,
  feeLines: listing.feeLines,
});

const factsFromCourse = (course) => ({
  name: course.name,
  code: course.courseCode,
  courseType: course.courseType,
  duration: course.duration,
  certification: course.certification,
  minimumQualification: course.minimumQualification,
  price: course.price,
  terms: course.terms,
  termTotals: course.terms.map((_, i) =>
    course.feeLines.reduce((sum, line) => sum + line.amounts[i], 0),
  ),
  feeLines: course.feeLines,
});

const Stepper = ({ step, reached, onSelect }) => (
  <ol className="flex mb-6">
    {STEPS.map((title, i) => {
      const current = i === step;
      const done = i < step;
      return (
        <li key={title} className="flex-1 min-w-0">
          <button
            type="button"
            onClick={() => onSelect(i)}
            disabled={i > reached}
            aria-current={current ? "step" : undefined}
            aria-label={`Step ${i + 1}: ${title}`}
            className="w-full flex flex-col items-center gap-2 px-1 text-center disabled:cursor-not-allowed"
          >
            <span
              className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold ${
                current
                  ? "bg-gradient-to-r from-purple-600 to-indigo-700 text-white"
                  : done
                    ? "bg-purple-100 text-purple-700"
                    : "bg-gray-200 text-gray-600"
              }`}
            >
              {done ? <Check className="w-4 h-4" /> : i + 1}
            </span>
            <span
              className={`hidden sm:block text-xs ${
                current ? "font-semibold text-gray-900" : "text-gray-600"
              }`}
            >
              {title}
            </span>
          </button>
        </li>
      );
    })}
  </ol>
);

// `course` is the intake being edited, or undefined when adding one
const CourseForm = ({ course }) => {
  const navigate = useNavigate();
  const { createCourse, updateCourse } = useCourseStore();
  const isEditing = Boolean(course);

  const [form, setForm] = useState(() => (course ? toForm(course) : emptyForm()));
  const [step, setStep] = useState(0);
  // The furthest step that can be opened. An existing course is already complete.
  const [reached, setReached] = useState(isEditing ? LAST_STEP : 0);
  const [listings, setListings] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const formRef = useRef(null);
  const headingRef = useRef(null);
  const reviewOpenedAt = useRef(0);

  useEffect(() => {
    const load = async () => {
      try {
        const [instructorResponse, listingResponse] = await Promise.all([
          courseAPI.getAvailableInstructors(),
          isEditing ? null : courseListAPI.getAll(),
        ]);
        setInstructors(instructorResponse.data.data);
        setListings(listingResponse?.data.data || []);
      } catch (error) {
        setLoadError(getErrorMessage(error));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isEditing]);

  const chosen = listings.find((l) => l._id === form.listing);
  let facts = null;
  if (isEditing) facts = factsFromCourse(course);
  else if (chosen) facts = factsFromListing(chosen);

  // The days, time and place of an earlier intake may not be known any more
  const isPast = hasIntakePassed(form);
  const daysMissing = !isPast && form.days.length === 0;

  // The current instructor stays selectable even if their account was deactivated
  const instructorChoices =
    course?.instructor && !instructors.some((i) => i._id === course.instructor._id)
      ? [course.instructor, ...instructors]
      : instructors;

  const update = (changes) =>
    setForm((current) => ({
      ...current,
      ...changes,
      // Choosing another course replaces the details with that course's own
      ...("listing" in changes &&
        detailsFromListing(listings.find((l) => l._id === changes.listing))),
    }));

  const handleInput = (e) => {
    const { name, type, checked, value } = e.target;
    update({ [name]: type === "checkbox" ? checked : value });
  };

  // Finds out about a repeat intake now, not after filling in the other steps.
  // The server checks again when saving.
  const intakeExists = async () => {
    try {
      const { data } = await courseAPI.getCourses({
        courseType: facts.courseType,
        intakeMonth: form.intakeMonth,
        limit: 1000,
      });
      return data.data.some(
        (c) =>
          c.listing === form.listing &&
          c.intakeYear === form.intakeYear &&
          c._id !== course?._id,
      );
    } catch {
      return false;
    }
  };

  const checkStep = async () => {
    if (!formRef.current.reportValidity()) return false;
    if (step === 0) {
      setBusy(true);
      const exists = await intakeExists();
      setBusy(false);
      if (exists) {
        toast.error(`${facts.name} already has a ${form.intakeMonth} ${form.intakeYear} intake`);
        return false;
      }
    }
    if (step === 3 && daysMissing) {
      toast.error("Choose at least one class day");
      return false;
    }
    return true;
  };

  const openStep = (target) => {
    if (target === LAST_STEP) reviewOpenedAt.current = Date.now();
    setStep(target);
    // Start each step at its top, and tell screen readers it changed
    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView({ block: "center" });
    });
  };

  const goTo = async (target) => {
    if (busy || target === step) return;
    if (target < step) {
      // A step left unfinished has to be passed again before the later ones open
      const complete =
        formRef.current.checkValidity() && !(step === 3 && daysMissing);
      if (!complete) setReached(step);
      openStep(target);
      return;
    }
    if (!(await checkStep())) return;
    setReached((furthest) => Math.max(furthest, step + 1));
    openStep(target);
  };

  const save = async () => {
    setBusy(true);
    const { days, time, room, listing, courseType: _type, instructor, instructorName, ...rest } = form;
    const data = {
      ...rest,
      ...(instructor === PAST_INSTRUCTOR ? { instructorName: instructorName.trim() } : { instructor }),
      maxStudents: Number(form.maxStudents),
      schedule: { days, time: time.trim(), room: room.trim() },
    };
    // The store shows the success or error message
    const result = isEditing
      ? await updateCourse(course._id, data)
      : await createCourse({ listing, ...data });

    if (result.success) {
      navigate(`/courses/${result.data._id}`);
    } else {
      setBusy(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (busy) return;
    if (step < LAST_STEP) {
      goTo(step + 1);
    } else if (Date.now() - reviewOpenedAt.current > 600) {
      // A double click on Next must not also press Save, which appears in its place
      save();
    }
  };

  const stepProps = {
    form,
    details: facts,
    isEditing,
    isPast,
    listings,
    instructors: instructorChoices,
    onInput: handleInput,
    onChange: update,
    goTo,
  };
  const StepContent = [CourseStep, FeesStep, DetailsStep, ScheduleStep, ReviewStep][step];
  const saveLabel = isEditing ? "Save changes" : "Add course";
  const secondaryButton =
    "inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50";

  return (
    <>
      <Link
        to={isEditing ? `/courses/${course._id}` : "/courses"}
        className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4"
      >
        <ArrowLeft className="w-4 h-4 mr-1" /> Cancel and go back
      </Link>
      <h1 className="text-3xl font-bold text-gray-900 flex items-center mb-6">
        <BookOpen className="w-8 h-8 mr-3 text-purple-600" />
        {isEditing ? "Edit Course" : "Add Course"}
      </h1>

      {loading && <FormSkeleton sections={[4]} />}
      {!loading && loadError && <p className="text-gray-700">{loadError}</p>}

      {!loading && !loadError && (
        <>
          <Stepper step={step} reached={reached} onSelect={goTo} />
          <form ref={formRef} onSubmit={handleSubmit}>
            <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6 mb-6">
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="text-lg font-semibold text-gray-900 mb-4 outline-none"
              >
                <span className="sr-only">Step {step + 1} of {STEPS.length}: </span>
                {STEPS[step]}
              </h2>
              {step > 0 && step < LAST_STEP && (
                <div className="mb-6">
                  <CourseHeading details={facts}>
                    <p className="mt-1 text-sm text-gray-600">
                      {form.intakeMonth} {form.intakeYear} intake
                    </p>
                  </CourseHeading>
                </div>
              )}
              <StepContent {...stepProps} />
            </section>

            <div className="flex justify-between gap-3">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => goTo(step - 1)}
                  disabled={busy}
                  className={secondaryButton}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" /> Back
                </button>
              ) : (
                <span />
              )}
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium text-white bg-gradient-to-r from-purple-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 disabled:opacity-50"
              >
                {step < LAST_STEP && (
                  <>
                    Next <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
                {step === LAST_STEP && (busy ? "Saving..." : saveLabel)}
              </button>
            </div>
          </form>
        </>
      )}
    </>
  );
};

export default CourseForm;
