// src/pages/CourseList/CourseListEditor.jsx
// Add or edit one entry in the course list.
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import FeeLinesEditor from "../../components/CourseList/FeeLinesEditor";
import { FormSkeleton } from "../../components/CourseList/LoadingSkeletons";
import OptionSelect from "../../components/CourseList/OptionSelect";
import { courseListAPI, getErrorMessage } from "../../services/courseListAPI";
import { formatCurrency } from "../../utils/feeFormatter";

const DURATIONS = [
  "1 month",
  "At least 1 month",
  "2 months",
  "3 months",
  "6 months",
  "1 year",
  "2 years",
  "Negotiable",
];

const VARIANT_TYPES = [
  { value: "level", label: "A level (III, II or I)" },
  { value: "short", label: "A short course" },
  { value: "option", label: "An option, such as a driving class" },
  { value: "none", label: "The full course, with no levels" },
];

const TEXT_FIELDS = [
  { name: "description", label: "Description", rows: 3, max: 1000 },
  { name: "breakdown", label: "Course breakdown", rows: 5, max: 4000 },
  { name: "requirements", label: "Requirements", rows: 6, max: 4000 },
  { name: "additionalInfo", label: "Additional information", rows: 5, max: 4000 },
];

const EMPTY_FORM = {
  courseType: "",
  name: "",
  code: "",
  variantType: "level",
  variant: "",
  duration: "6 months",
  certification: "",
  minimumQualification: "",
  priceMode: "fixed",
  terms: ["Term 1", "Term 2"],
  feeLines: [{ name: "Tuition", amounts: ["", ""] }],
  description: "",
  breakdown: "",
  requirements: "",
  additionalInfo: "",
  workshopRequired: false,
  skillsLabRequired: false,
};

const toForm = (course) => {
  const form = {};
  Object.keys(EMPTY_FORM).forEach((field) => {
    form[field] = course[field] ?? EMPTY_FORM[field];
  });
  form.courseType = course.courseType?._id || "";
  form.certification = course.certification?._id || "";
  if (course.priceMode === "agreed") {
    form.terms = EMPTY_FORM.terms;
    form.feeLines = EMPTY_FORM.feeLines;
  }
  return form;
};

const toPayload = (form) => ({
  ...form,
  feeLines: form.feeLines.map((line) => ({
    name: line.name,
    amounts: line.amounts.map((a) => Number(a) || 0),
  })),
});

const priceText = (price) =>
  price.priceMode === "agreed"
    ? "Agreed with student"
    : `${formatCurrency(price.total)} (${price.terms
        .map((term, i) => {
          const amount = price.feeLines.reduce((sum, l) => sum + (l.amounts[i] || 0), 0);
          return `${term}: ${formatCurrency(amount)}`;
        })
        .join(", ")})`;

const inputClass =
  "block w-full px-3 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500";
const labelClass = "block text-sm font-medium text-gray-700 mb-1";

const Section = ({ title, children }) => (
  <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
    <h2 className="text-lg font-semibold text-gray-900 mb-4">{title}</h2>
    {children}
  </section>
);

const Required = () => <span className="text-red-500">*</span>;

const CourseListEditor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [options, setOptions] = useState([]);
  const [priceHistory, setPriceHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const [optionResponse, courseResponse] = await Promise.all([
          courseListAPI.getOptions(),
          id ? courseListAPI.getOne(id) : null,
        ]);
        if (cancelled) return;
        setOptions(optionResponse.data.data);
        const course = courseResponse?.data.data;
        setForm(course ? toForm(course) : EMPTY_FORM);
        setPriceHistory(course?.priceHistory || []);
      } catch (error) {
        if (!cancelled) setLoadError(getErrorMessage(error));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const update = (changes) => setForm((current) => ({ ...current, ...changes }));
  const handleInput = (e) => {
    const { name, type, checked, value } = e.target;
    update({ [name]: type === "checkbox" ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.courseType) return toast.error("Choose a course type");
    if (!form.certification) return toast.error("Choose a certification");

    setSaving(true);
    try {
      const payload = toPayload(form);
      const { data } = id
        ? await courseListAPI.update(id, payload)
        : await courseListAPI.create(payload);
      toast.success(data.message);
      navigate("/course-list");
    } catch (error) {
      toast.error(getErrorMessage(error));
      setSaving(false);
    }
  };

  const pageHeader = (
    <>
      <Link
        to="/course-list"
        className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4"
      >
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to course list
      </Link>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">
        {id ? "Edit course" : "Add a course to the list"}
      </h1>
    </>
  );

  if (loading) {
    return (
      <>
        {pageHeader}
        <FormSkeleton sections={[8, 4]} />
      </>
    );
  }
  if (loadError) {
    return (
      <>
        {pageHeader}
        <p className="text-gray-700">{loadError}</p>
      </>
    );
  }

  return (
    <>
      {pageHeader}

      <form onSubmit={handleSubmit}>
        <Section title="Course">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <OptionSelect
              id="courseType"
              label="Course type"
              kind="courseType"
              options={options}
              value={form.courseType}
              onChange={(courseType) => update({ courseType })}
              onAdded={(option) => setOptions((all) => [...all, option])}
            />
            <div>
              <label htmlFor="name" className={labelClass}>
                Course name <Required />
              </label>
              <input
                id="name"
                name="name"
                required
                maxLength={100}
                value={form.name}
                onChange={handleInput}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="variantType" className={labelClass}>
                This entry is
              </label>
              <select
                id="variantType"
                name="variantType"
                value={form.variantType}
                onChange={(e) => update({ variantType: e.target.value, variant: "" })}
                className={inputClass}
              >
                {VARIANT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            {form.variantType === "level" && (
              <div>
                <label htmlFor="variant" className={labelClass}>
                  Level <Required />
                </label>
                <select
                  id="variant"
                  name="variant"
                  required
                  value={form.variant}
                  onChange={handleInput}
                  className={inputClass}
                >
                  <option value="">Choose...</option>
                  <option value="III">Level III</option>
                  <option value="II">Level II</option>
                  <option value="I">Level I</option>
                </select>
              </div>
            )}
            {["short", "option"].includes(form.variantType) && (
              <div>
                <label htmlFor="variant" className={labelClass}>
                  {form.variantType === "short" ? "Short course name" : "Option name"}{" "}
                  <Required />
                </label>
                <input
                  id="variant"
                  name="variant"
                  required
                  maxLength={100}
                  value={form.variant}
                  onChange={handleInput}
                  className={inputClass}
                />
              </div>
            )}
            <div>
              <label htmlFor="code" className={labelClass}>
                Course code <Required />
              </label>
              <input
                id="code"
                name="code"
                required
                maxLength={4}
                pattern="[A-Za-z]{2,4}"
                title="2 to 4 letters"
                value={form.code}
                onChange={(e) => update({ code: e.target.value.toUpperCase() })}
                className={inputClass}
              />
              <p className="mt-1 text-xs text-gray-500">
                2 to 4 letters, such as PLB. Use the same code for every level and option of
                this course.
              </p>
            </div>
            <div>
              <label htmlFor="duration" className={labelClass}>
                Duration
              </label>
              <select
                id="duration"
                name="duration"
                value={form.duration}
                onChange={handleInput}
                className={inputClass}
              >
                <option value="">Not set</option>
                {DURATIONS.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>
            <OptionSelect
              id="certification"
              label="Certification"
              kind="certification"
              options={options}
              value={form.certification}
              onChange={(certification) => update({ certification })}
              onAdded={(option) => setOptions((all) => [...all, option])}
            />
            <div>
              <label htmlFor="minimumQualification" className={labelClass}>
                Minimum qualification
              </label>
              <input
                id="minimumQualification"
                name="minimumQualification"
                maxLength={200}
                value={form.minimumQualification}
                onChange={handleInput}
                className={inputClass}
              />
            </div>
          </div>
        </Section>

        <Section title="Fees">
          <div className="flex flex-col sm:flex-row gap-x-6 gap-y-2 mb-4 text-sm text-gray-700">
            <label className="inline-flex items-center">
              <input
                type="radio"
                name="priceMode"
                value="fixed"
                checked={form.priceMode === "fixed"}
                onChange={handleInput}
                className="mr-2"
              />
              Fixed price
            </label>
            <label className="inline-flex items-center">
              <input
                type="radio"
                name="priceMode"
                value="agreed"
                checked={form.priceMode === "agreed"}
                onChange={handleInput}
                className="mr-2"
              />
              Price agreed with each student
            </label>
          </div>
          {form.priceMode === "fixed" ? (
            <FeeLinesEditor terms={form.terms} feeLines={form.feeLines} onChange={update} />
          ) : (
            <p className="text-sm text-gray-600">
              There is no set price. It is agreed with each student when they enrol.
            </p>
          )}

          {priceHistory.length > 0 && (
            <div className="mt-6 pt-4 border-t border-gray-200">
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Price changes</h3>
              <ul className="space-y-2 text-sm text-gray-700">
                {[...priceHistory].reverse().map((change, i) => (
                  <li key={i}>
                    <span className="font-medium">
                      {new Date(change.changedAt).toLocaleString("en-KE", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                      , {change.changedBy?.name || "Deleted user"}
                    </span>
                    <div>From: {priceText(change.from)}</div>
                    <div>To: {priceText(change.to)}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Section>

        <Section title="Details">
          <div className="space-y-4">
            {TEXT_FIELDS.map((field) => (
              <div key={field.name}>
                <label htmlFor={field.name} className={labelClass}>
                  {field.label}
                </label>
                <textarea
                  id={field.name}
                  name={field.name}
                  rows={field.rows}
                  maxLength={field.max}
                  value={form[field.name]}
                  onChange={handleInput}
                  className={inputClass}
                />
              </div>
            ))}
            <div className="flex flex-wrap gap-6 text-sm text-gray-700">
              <label className="inline-flex items-center">
                <input
                  type="checkbox"
                  name="workshopRequired"
                  checked={form.workshopRequired}
                  onChange={handleInput}
                  className="mr-2"
                />
                Workshop required
              </label>
              <label className="inline-flex items-center">
                <input
                  type="checkbox"
                  name="skillsLabRequired"
                  checked={form.skillsLabRequired}
                  onChange={handleInput}
                  className="mr-2"
                />
                Skills lab required
              </label>
            </div>
          </div>
        </Section>

        <div className="flex justify-end gap-3">
          <Link
            to="/course-list"
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-gradient-to-r from-purple-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </>
  );
};

export default CourseListEditor;
