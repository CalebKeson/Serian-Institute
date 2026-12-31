// src/pages/CourseList/CourseList.jsx
// The college's course list. Admins set up each course and its price here once.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { Edit, Eye, EyeOff, Library, Plus, Tags } from "lucide-react";
import toast from "react-hot-toast";
import { CourseListSkeleton } from "../../components/CourseList/LoadingSkeletons";
import OptionManager from "../../components/CourseList/OptionManager";
import { Empty } from "../../components/Common/PageKit";
import { LoadFailed, PageHeader, SearchBox } from "../../components/Fees/FeesKit";
import { courseListAPI, getErrorMessage } from "../../services/courseListAPI";
import { formatCurrency } from "../../utils/feeFormatter";
import { CARD, ICON_BUTTON, PAGE, PRIMARY, SECONDARY } from "../../utils/feesStyles";

const variantLabel = (course) => {
  if (course.variantType === "level") return `Level ${course.variant}`;
  return course.variant || "Full course";
};

// Put all levels, short courses and options of one course together
const groupByCourse = (courses) => {
  const groups = new Map();
  courses.forEach((course) => {
    if (!groups.has(course.name)) groups.set(course.name, []);
    groups.get(course.name).push(course);
  });
  return [...groups.entries()];
};

const CourseList = () => {
  const [courses, setCourses] = useState([]);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  const load = useCallback(async () => {
    try {
      const [courseResponse, optionResponse] = await Promise.all([
        courseListAPI.getAll(true),
        courseListAPI.getOptions(),
      ]);
      setCourses(courseResponse.data.data);
      setOptions(optionResponse.data.data);
      setLoadError("");
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const hiddenCount = courses.filter((c) => !c.isActive).length;

  const groups = useMemo(() => {
    const term = search.trim().toLowerCase();
    return groupByCourse(
      courses.filter(
        (c) =>
          (showHidden || c.isActive) &&
          (!term ||
            [c.name, c.code, c.variant, c.courseType?.name].some((text) =>
              text?.toLowerCase().includes(term),
            )),
      ),
    );
  }, [courses, search, showHidden]);

  const toggleVisible = async (course) => {
    try {
      const { data } = await courseListAPI.setVisible(course._id, !course.isActive);
      toast.success(data.message);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className={PAGE}>
      <PageHeader title="Course list" note="Every course the college offers, with its fees">
        <button type="button" onClick={() => setShowOptions(!showOptions)} aria-expanded={showOptions} className={SECONDARY}>
          <Tags className="w-4 h-4 mr-2" />
          Types & certifications
        </button>
        <Link to="/course-list/add" className={PRIMARY}><Plus className="w-4 h-4 mr-2" />Add to list</Link>
      </PageHeader>

      {showOptions && <OptionManager options={options} onChanged={load} />}

      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <SearchBox value={search} onChange={setSearch} placeholder="Search by name, code or type" className="w-full sm:w-80" />
        {hiddenCount > 0 && (
          <label className="inline-flex items-center text-sm text-gray-700">
            <input
              type="checkbox"
              checked={showHidden}
              onChange={(e) => setShowHidden(e.target.checked)}
              className="mr-2 h-4 w-4 accent-blue-600"
            />
            Show hidden courses ({hiddenCount})
          </label>
        )}
      </div>

      {loading && <CourseListSkeleton />}

      {!loading && loadError && <LoadFailed onRetry={load}>{loadError}</LoadFailed>}

      {!loading && !loadError && groups.length === 0 && (
        <section className={CARD}>
          <Empty icon={Library} title={courses.length === 0 ? "The course list is empty" : "No courses match"}>
            {courses.length === 0 ? "Use “Add to list” to add the first course." : "Try another name, code or type."}
          </Empty>
        </section>
      )}

      {!loadError &&
        groups.map(([name, entries]) => (
          <section
            key={name}
            className={`${CARD} overflow-hidden`}
          >
            <header className="px-5 py-3 border-b border-gray-200 flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="font-semibold text-gray-900">{name}</h2>
              <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-xs font-medium">
                {entries[0].code}
              </span>
              <span className="text-sm text-gray-500">{entries[0].courseType?.name}</span>
            </header>
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[45rem] text-sm table-fixed">
                <thead className="bg-gray-50 text-left text-gray-600">
                  <tr>
                    <th className="px-5 py-2 font-medium w-[28%]">Level or option</th>
                    <th className="px-3 py-2 font-medium">Duration</th>
                    <th className="px-3 py-2 font-medium">Certification</th>
                    <th className="px-3 py-2 font-medium w-[24%]">Payments</th>
                    <th className="px-3 py-2 font-medium text-right">Total fee</th>
                    <th className="px-5 py-2 w-28"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {entries.map((course) => (
                    <tr key={course._id} className={course.isActive ? "" : "text-gray-400"}>
                      <td className="px-5 py-3 font-medium">
                        {variantLabel(course)}
                        {!course.isActive && " (hidden)"}
                      </td>
                      <td className="px-3 py-3">{course.duration || "Not set"}</td>
                      <td className="px-3 py-3">{course.certification?.name}</td>
                      <td className="px-3 py-3">
                        {course.terms.map((term, i) => (
                          <div key={i}>
                            {term}: {formatCurrency(course.termTotals[i])}
                          </div>
                        ))}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold">
                        {course.priceMode === "agreed"
                          ? "Agreed with student"
                          : formatCurrency(course.totalFee)}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <Link
                          to={`/course-list/edit/${course._id}`}
                          aria-label={`Edit ${course.displayName}`}
                          title="Edit"
                          className={ICON_BUTTON}
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => toggleVisible(course)}
                          aria-label={`${course.isActive ? "Hide" : "Show"} ${course.displayName}`}
                          title={course.isActive ? "Hide" : "Show"}
                          className={ICON_BUTTON}
                        >
                          {course.isActive ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
    </div>
  );
};

export default CourseList;
