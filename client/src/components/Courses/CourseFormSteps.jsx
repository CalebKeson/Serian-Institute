// src/components/Courses/CourseFormSteps.jsx
// The five steps of the add and edit course form. CourseForm.jsx holds the data.
import React from "react";
import { hasIntakePassed } from "../../utils/pastRecords";
import { formatCurrency } from "../../utils/feeFormatter";
import { INPUT, LABEL } from "../../utils/feesStyles";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAYS = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
];
const STATUSES = ["active", "inactive", "completed", "cancelled"];

const TEXT_FIELDS = [
  { name: "description", label: "Description", rows: 3, max: 1000 },
  { name: "courseBreakdown", label: "Course breakdown", rows: 5, max: 4000 },
  { name: "requirements", label: "Requirements", rows: 6, max: 4000 },
  { name: "notes", label: "Additional information", rows: 5, max: 4000 },
];
const FACILITIES = [
  { name: "workshopRequired", label: "Workshop required" },
  { name: "skillsLabRequired", label: "Skills lab required" },
];

// Chosen in place of an instructor when the name is typed instead
export const PAST_INSTRUCTOR = "past";

// Text areas grow with their rows, so the height is only for one-line boxes
const inputClass = `${INPUT} disabled:bg-gray-100 disabled:text-gray-500`;
const textClass = `${INPUT} !h-auto py-2`;

const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const Field = ({ id, label, optional, children }) => (
  <div>
    <label htmlFor={id} className={LABEL}>
      {label} {optional ? "(optional)" : <span className="text-red-600">*</span>}
    </label>
    {children}
  </div>
);

const Fact = ({ label, children }) => (
  <div>
    <dt className="text-gray-600">{label}</dt>
    <dd className="font-semibold text-gray-900 break-words">{children || "Not set"}</dd>
  </div>
);

export const CourseHeading = ({ details, children }) => (
  <div className="p-4 bg-blue-50 rounded-lg">
    <h3 className="flex flex-wrap items-center gap-2 text-lg font-semibold text-gray-900">
      {details.name}
      <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-xs font-medium">
        {details.code}
      </span>
    </h3>
    {children}
  </div>
);

export const CourseStep = ({ form, details, isEditing, listings, onInput, onChange }) => {
  const types = [...new Set(listings.map((l) => l.courseType?.name))].filter(Boolean).sort();
  const choices = listings.filter((l) => l.courseType?.name === form.courseType);

  return (
    <>
      {!isEditing && listings.length === 0 && (
        <p className="text-sm text-gray-600">
          The course list is empty. An admin needs to add courses to it first.
        </p>
      )}
      {!isEditing && listings.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <Field id="courseType" label="Course type">
            <select
              id="courseType"
              required
              value={form.courseType}
              onChange={(e) => onChange({ courseType: e.target.value, listing: "" })}
              className={inputClass}
            >
              <option value="">Choose...</option>
              {types.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </Field>
          <Field id="listing" label="Level, short course or option">
            <select
              id="listing"
              required
              disabled={!form.courseType}
              value={form.listing}
              onChange={(e) => onChange({ listing: e.target.value })}
              className={inputClass}
            >
              <option value="">
                {form.courseType ? "Choose..." : "Choose a course type first"}
              </option>
              {choices.map((listing) => (
                <option
                  key={listing._id}
                  value={listing._id}
                  disabled={listing.priceMode === "agreed"}
                >
                  {listing.displayName}
                  {listing.priceMode === "agreed" ? " (not available yet)" : ""}
                </option>
              ))}
            </select>
          </Field>
        </div>
      )}

      {details && (
        <div className="mb-4">
          <CourseHeading details={details}>
            <p className="mt-1 text-sm text-gray-600">
              {details.courseType}
              {details.duration && `, ${details.duration}`}
            </p>
          </CourseHeading>
          {isEditing && (
            <p className="mt-2 text-xs text-gray-500">
              The course itself can't be changed after it is added.
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field id="intakeMonth" label="Intake month">
          <select
            id="intakeMonth"
            name="intakeMonth"
            required
            value={form.intakeMonth}
            onChange={onInput}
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
            onChange={onInput}
            className={inputClass}
          />
        </Field>
      </div>
      {!isEditing && hasIntakePassed(form) && (
        <p className="mt-2 text-sm text-gray-600">
          This is an earlier intake. If the course has finished, choose the status Completed in
          step 4. You can type the instructor's name if they have left, and still add the students who
          trained on it.
        </p>
      )}
    </>
  );
};

export const FeesStep = ({ details, isEditing }) => (
  <>
    <div className="relative overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            <th className="px-3 py-2 text-left font-medium">Fee</th>
            {details.terms.map((term, i) => (
              <th key={i} className="px-3 py-2 text-right font-medium">{term}</th>
            ))}
            {details.terms.length > 1 && (
              <th className="px-3 py-2 text-right font-medium">Total</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {details.feeLines.map((line, i) => (
            <tr key={i}>
              <td className="px-3 py-2 text-gray-900">{line.name}</td>
              {line.amounts.map((amount, term) => (
                <td key={term} className="px-3 py-2 text-right whitespace-nowrap">
                  {formatCurrency(amount)}
                </td>
              ))}
              {details.terms.length > 1 && (
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  {formatCurrency(line.amounts.reduce((sum, a) => sum + a, 0))}
                </td>
              )}
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t border-gray-300 font-semibold text-gray-900">
          <tr>
            <td className="px-3 py-2">Total</td>
            {details.termTotals.map((total, i) => (
              <td key={i} className="px-3 py-2 text-right whitespace-nowrap">
                {formatCurrency(total)}
              </td>
            ))}
            {details.terms.length > 1 && (
              <td className="px-3 py-2 text-right whitespace-nowrap">
                {formatCurrency(details.price)}
              </td>
            )}
          </tr>
        </tfoot>
      </table>
    </div>
    <dl className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
      <Fact label="Certification">{details.certification}</Fact>
      <Fact label="Minimum qualification">{details.minimumQualification}</Fact>
      <Fact label="Duration">{details.duration}</Fact>
    </dl>
    <p className="mt-6 text-xs text-gray-500">
      {isEditing
        ? "These were copied from the course list when this course was added, and stay the same for this intake."
        : "These come from the course list. An admin can change them there."}
    </p>
  </>
);

export const DetailsStep = ({ form, onInput }) => (
  <div className="space-y-4">
    <p className="text-sm text-gray-600">
      Filled in from the course list. Changes here apply to this intake only.
    </p>
    {TEXT_FIELDS.map((field) => (
      <div key={field.name}>
        <label htmlFor={field.name} className={LABEL}>
          {field.label}
        </label>
        <textarea
          id={field.name}
          name={field.name}
          rows={field.rows}
          maxLength={field.max}
          value={form[field.name]}
          onChange={onInput}
          className={textClass}
        />
      </div>
    ))}
    <div className="flex flex-wrap gap-6 text-sm text-gray-700">
      {FACILITIES.map((facility) => (
        <label key={facility.name} className="inline-flex items-center">
          <input
            type="checkbox"
            name={facility.name}
            checked={form[facility.name]}
            onChange={onInput}
            className="mr-2 h-4 w-4 accent-blue-600"
          />
          {facility.label}
        </label>
      ))}
    </div>
  </div>
);

export const ScheduleStep = ({ form, isPast, instructors, onInput, onChange }) => {
  const toggleDay = (day) =>
    onChange({
      days: DAYS.filter((d) => (d === day ? !form.days.includes(d) : form.days.includes(d))),
    });

  return (
    <>
      <Field id="instructor" label="Instructor">
        <select
          id="instructor"
          name="instructor"
          required
          value={form.instructor}
          onChange={onInput}
          className={inputClass}
        >
          <option value="">Choose...</option>
          {instructors.map((i) => (
            <option key={i._id} value={i._id}>
              {i.name} ({i.email})
            </option>
          ))}
          {isPast && <option value={PAST_INSTRUCTOR}>Someone who has left (type their name)</option>}
        </select>
      </Field>
      {isPast && form.instructor === PAST_INSTRUCTOR && (
        <div className="mt-4">
          <Field id="instructorName" label="Instructor's name">
            <input
              id="instructorName"
              name="instructorName"
              required
              pattern=".*\S.*"
              title="The name of the instructor who taught this course"
              maxLength={100}
              value={form.instructorName}
              onChange={onInput}
              className={inputClass}
            />
          </Field>
        </div>
      )}

      <fieldset className="mt-4">
        <legend className={LABEL}>
          Class days {isPast ? "(optional)" : <span className="text-red-600">*</span>}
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
                className="mr-2 h-4 w-4 accent-blue-600"
              />
              {day}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <Field id="time" label="Class time" optional={isPast}>
          <input
            id="time"
            name="time"
            required={!isPast}
            pattern=".*\S.*"
            title="The class time, such as 9:00 AM - 12:00 PM"
            placeholder="Such as 9:00 AM - 12:00 PM"
            value={form.time}
            onChange={onInput}
            className={inputClass}
          />
        </Field>
        <Field id="room" label="Place" optional={isPast}>
          <input
            id="room"
            name="room"
            required={!isPast}
            pattern=".*\S.*"
            title="Where the class meets, such as Workshop 1"
            maxLength={50}
            placeholder="Such as Workshop 1"
            value={form.room}
            onChange={onInput}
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
            onChange={onInput}
            className={inputClass}
          />
        </Field>
        <Field id="status" label="Status">
          <select
            id="status"
            name="status"
            value={form.status}
            onChange={onInput}
            className={inputClass}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {capitalise(s)}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </>
  );
};

const ReviewGroup = ({ title, onEdit, children }) => (
  <div className="py-5 first:pt-0 last:pb-0">
    <div className="flex items-center justify-between mb-3">
      <h3 className="font-semibold text-gray-900">{title}</h3>
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Change ${title.toLowerCase()}`}
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          Change
        </button>
      )}
    </div>
    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">{children}</dl>
  </div>
);

export const ReviewStep = ({ form, details, instructors, goTo }) => {
  const instructorName =
    form.instructor === PAST_INSTRUCTOR
      ? form.instructorName.trim()
      : instructors.find((i) => i._id === form.instructor)?.name;
  const facilities = FACILITIES.filter((f) => form[f.name]).map((f) => f.label);

  return (
    <div className="divide-y divide-gray-200">
      <ReviewGroup title="Course" onEdit={() => goTo(0)}>
        <Fact label="Course">{details.name}</Fact>
        <Fact label="Course code">{details.code}</Fact>
        <Fact label="Intake">{`${form.intakeMonth} ${form.intakeYear}`}</Fact>
      </ReviewGroup>
      <ReviewGroup title="Fees and certification">
        <Fact label="Total fee">{formatCurrency(details.price)}</Fact>
        {details.terms.length > 1 &&
          details.terms.map((term, i) => (
            <Fact key={i} label={term}>{formatCurrency(details.termTotals[i])}</Fact>
          ))}
        <Fact label="Certification">{details.certification}</Fact>
        <Fact label="Duration">{details.duration}</Fact>
      </ReviewGroup>
      <ReviewGroup title="Instructor and schedule" onEdit={() => goTo(3)}>
        <Fact label="Instructor">{instructorName}</Fact>
        <Fact label="Class days">{form.days.join(", ")}</Fact>
        <Fact label="Class time">{form.time}</Fact>
        <Fact label="Place">{form.room}</Fact>
        <Fact label="Maximum students">{form.maxStudents}</Fact>
        <Fact label="Status">{capitalise(form.status)}</Fact>
      </ReviewGroup>
      <ReviewGroup title="Details" onEdit={() => goTo(2)}>
        {TEXT_FIELDS.map((field) => (
          <div key={field.name} className="sm:col-span-3">
            <dt className="text-gray-600">{field.label}</dt>
            <dd className="text-gray-900 whitespace-pre-line break-words">
              {form[field.name].trim() || "None"}
            </dd>
          </div>
        ))}
        <Fact label="Facilities">{facilities.join(", ") || "None needed"}</Fact>
      </ReviewGroup>
    </div>
  );
};
