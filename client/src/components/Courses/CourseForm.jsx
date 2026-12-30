// src/components/Courses/CourseForm.jsx
// Opens a course from the course list for one intake, or edits that intake.
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeft, BookOpen } from "lucide-react";
import toast from "react-hot-toast";
import { FormSkeleton } from "../CourseList/LoadingSkeletons";
import { courseAPI } from "../../services/courseAPI";
import { courseListAPI, getErrorMessage } from "../../services/courseListAPI";
import { useCourseStore } from "../../stores/courseStore";
import { formatCurrency } from "../../utils/feeFormatter";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const STATUSES = ["active", "inactive", "completed", "cancelled"];

const emptyForm = () => ({
  listing: "",
  intakeMonth: "",
  intakeYear: String(new Date().getFullYear()),
  instructor: "",
  days: [],
  time: "",
  room: "",
  maxStudents: 20,
  status: "active",
});

const toForm = (course) => ({
  listing: course.listing,
  intakeMonth: course.intakeMonth,
  intakeYear: course.intakeYear,
  instructor: course.instructor?._id || "",
  days: course.schedule?.days || [],
  time: course.schedule?.time || "",
  room: course.schedule?.room || "",
  maxStudents: course.maxStudents,
  status: course.status,
});

const inputClass =
  "block w-full px-3 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 disabled:bg-gray-100 disabled:text-gray-600";

const Field = ({ id, label, children }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">
      {label} <span className="text-red-500">*</span>
    </label>
    {children}
  </div>
);

const Section = ({ title, children }) => (
  <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
    <h2 className="text-lg font-semibold text-gray-900 mb-4">{title}</h2>
    {children}
  </section>
);

// Name, fee, duration and certification, which come from the course list
const CourseSummary = ({ name, code, duration, certification, price, terms, termTotals }) => (
  <div className="mt-4 p-4 bg-purple-50 rounded-lg">
    <h3 className="mb-3 flex flex-wrap items-center gap-2 text-lg font-semibold text-gray-900">
      {name}
      <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 text-xs font-medium">
        {code}
      </span>
    </h3>
    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
      <div>
        <dt className="text-gray-600">Fee</dt>
        <dd className="font-semibold text-gray-900">{formatCurrency(price)}</dd>
        {terms.length > 1 &&
          terms.map((term, i) => (
            <dd key={i} className="text-gray-600">
              {term}: {formatCurrency(termTotals[i])}
            </dd>
          ))}
      </div>
      <div>
        <dt className="text-gray-600">Duration</dt>
        <dd className="font-semibold text-gray-900">{duration || "Not set"}</dd>
      </div>
      <div>
        <dt className="text-gray-600">Certification</dt>
        <dd className="font-semibold text-gray-900">{certification}</dd>
      </div>
    </dl>
  </div>
);

// `course` is the intake being edited, or undefined when adding one
const CourseForm = ({ course }) => {
  const navigate = useNavigate();
  const { createCourse, updateCourse } = useCourseStore();
  const [form, setForm] = useState(() => (course ? toForm(course) : emptyForm()));
  const [listings, setListings] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  const isEditing = Boolean(course);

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

  // One group in the dropdown for each course, with its levels and options inside
  const listingGroups = useMemo(() => {
    const groups = new Map();
    listings.forEach((listing) => {
      groups.set(listing.name, [...(groups.get(listing.name) || []), listing]);
    });
    return [...groups.entries()];
  }, [listings]);

  const chosen = listings.find((l) => l._id === form.listing);

  // The current instructor stays selectable even if their account was deactivated
  const instructorChoices =
    course?.instructor && !instructors.some((i) => i._id === course.instructor._id)
      ? [course.instructor, ...instructors]
      : instructors;

  const handleInput = (e) =>
    setForm((current) => ({ ...current, [e.target.name]: e.target.value }));

  const toggleDay = (day) =>
    setForm((current) => ({
      ...current,
      days: DAYS.filter((d) => (d === day ? !current.days.includes(d) : current.days.includes(d))),
    }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.days.length === 0) {
      toast.error("Choose at least one class day");
      return;
    }

    setSaving(true);
    const { days, time, room, listing, ...rest } = form;
    const data = {
      ...rest,
      maxStudents: Number(form.maxStudents),
      schedule: { days, time, room },
    };
    // The store shows the success or error message
    const result = isEditing
      ? await updateCourse(course._id, data)
      : await createCourse({ listing, ...data });

    if (result.success) {
      navigate(`/courses/${result.data._id}`);
    } else {
      setSaving(false);
    }
  };

  const cancelPath = isEditing ? `/courses/${course._id}` : "/courses";

  return (
    <div className="max-w-4xl mx-auto">
      <Link
        to={cancelPath}
        className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4"
      >
        <ArrowLeft className="w-4 h-4 mr-1" /> Back
      </Link>
      <h1 className="text-3xl font-bold text-gray-900 flex items-center mb-6">
        <BookOpen className="w-8 h-8 mr-3 text-purple-600" />
        {isEditing ? "Edit Course" : "Add Course"}
      </h1>

      {loading && <FormSkeleton sections={[3, 6]} />}
      {!loading && loadError && <p className="text-gray-700">{loadError}</p>}

      {!loading && !loadError && (
        <form onSubmit={handleSubmit}>
          <Section title="Course and intake">
            {isEditing ? (
              <>
                <CourseSummary
                  name={course.name}
                  code={course.courseCode}
                  price={course.price}
                  terms={course.terms}
                  termTotals={course.terms.map((_, i) =>
                    course.feeLines.reduce((sum, line) => sum + line.amounts[i], 0),
                  )}
                  duration={course.duration}
                  certification={course.certification}
                />
                <p className="mt-2 text-xs text-gray-500">
                  These were copied from the course list when this course was added, and stay the
                  same for this intake.
                </p>
              </>
            ) : (
              <>
                <Field id="listing" label="Course">
                  <select
                    id="listing"
                    name="listing"
                    required
                    value={form.listing}
                    onChange={handleInput}
                    className={inputClass}
                  >
                    <option value="">Choose from the course list...</option>
                    {listingGroups.map(([name, entries]) => (
                      <optgroup key={name} label={name}>
                        {entries.map((listing) => (
                          <option
                            key={listing._id}
                            value={listing._id}
                            disabled={listing.priceMode === "agreed"}
                          >
                            {listing.displayName}
                            {listing.priceMode === "agreed" ? " (not available yet)" : ""}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </Field>
                {listings.length === 0 && (
                  <p className="mt-2 text-sm text-gray-600">
                    The course list is empty. An admin needs to add courses to it first.
                  </p>
                )}
                {chosen && (
                  <CourseSummary
                    name={chosen.displayName}
                    code={chosen.code}
                    price={chosen.totalFee}
                    terms={chosen.terms}
                    termTotals={chosen.termTotals}
                    duration={chosen.duration}
                    certification={chosen.certification?.name}
                  />
                )}
              </>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <Field id="intakeMonth" label="Intake month">
                <select
                  id="intakeMonth"
                  name="intakeMonth"
                  required
                  value={form.intakeMonth}
                  onChange={handleInput}
                  className={inputClass}
                >
                  <option value="">Choose...</option>
                  {MONTHS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </Field>
              <Field id="intakeYear" label="Intake year">
                <input
                  id="intakeYear"
                  name="intakeYear"
                  required
                  inputMode="numeric"
                  pattern="20[0-9]{2}"
                  title="A 4-digit year, such as 2027"
                  maxLength={4}
                  value={form.intakeYear}
                  onChange={handleInput}
                  className={inputClass}
                />
              </Field>
            </div>
          </Section>

          <Section title="Instructor and schedule">
            <Field id="instructor" label="Instructor">
              <select
                id="instructor"
                name="instructor"
                required
                value={form.instructor}
                onChange={handleInput}
                className={inputClass}
              >
                <option value="">Choose...</option>
                {instructorChoices.map((i) => (
                  <option key={i._id} value={i._id}>
                    {i.name} ({i.email})
                  </option>
                ))}
              </select>
            </Field>

            <fieldset className="mt-4">
              <legend className="block text-sm font-medium text-gray-700 mb-1">
                Class days <span className="text-red-500">*</span>
              </legend>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DAYS.map((day) => (
                  <label
                    key={day}
                    className="flex items-center px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={form.days.includes(day)}
                      onChange={() => toggleDay(day)}
                      className="mr-2"
                    />
                    {day}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <Field id="time" label="Class time">
                <input
                  id="time"
                  name="time"
                  required
                  placeholder="Such as 9:00 AM - 12:00 PM"
                  value={form.time}
                  onChange={handleInput}
                  className={inputClass}
                />
              </Field>
              <Field id="room" label="Place">
                <input
                  id="room"
                  name="room"
                  required
                  maxLength={50}
                  placeholder="Such as Workshop 1"
                  value={form.room}
                  onChange={handleInput}
                  className={inputClass}
                />
              </Field>
              <Field id="maxStudents" label="Maximum students">
                <input
                  id="maxStudents"
                  name="maxStudents"
                  type="number"
                  required
                  min="1"
                  max="100"
                  value={form.maxStudents}
                  onChange={handleInput}
                  className={inputClass}
                />
              </Field>
              <Field id="status" label="Status">
                <select
                  id="status"
                  name="status"
                  value={form.status}
                  onChange={handleInput}
                  className={inputClass}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Section>

          <div className="flex justify-end gap-3">
            <Link
              to={cancelPath}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-gradient-to-r from-purple-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 disabled:opacity-50"
            >
              {saving ? "Saving..." : isEditing ? "Save changes" : "Add course"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default CourseForm;
