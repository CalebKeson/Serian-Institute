// src/components/CourseList/OptionManager.jsx
// Hide, show or delete course types and certifications.
import React, { useState } from "react";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { courseListAPI, getErrorMessage } from "../../services/courseListAPI";
import { ConfirmDelete } from "../Common/PageKit";

const LISTS = [
  { kind: "courseType", title: "Course types" },
  { kind: "certification", title: "Certifications" },
];

const OptionManager = ({ options, onChanged }) => {
  const [deleting, setDeleting] = useState(null);

  const run = async (request) => {
    try {
      const { data } = await request;
      toast.success(data.message);
      onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleDelete = async () => {
    await run(courseListAPI.deleteOption(deleting._id));
    setDeleting(null);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
      {LISTS.map(({ kind, title }) => {
        const entries = options.filter((o) => o.kind === kind);
        return (
          <div key={kind}>
            <h2 className="font-semibold text-gray-900 mb-2">{title}</h2>
            {entries.length === 0 && (
              <p className="text-sm text-gray-500">
                None yet. Add them from the dropdown when adding a course.
              </p>
            )}
            <ul className="divide-y divide-gray-100">
              {entries.map((option) => (
                <li key={option._id} className="flex items-center gap-2 py-2 text-sm">
                  <span
                    className={`flex-1 min-w-0 ${option.isActive ? "text-gray-900" : "text-gray-400"}`}
                  >
                    {option.name}
                    {!option.isActive && " (hidden)"}
                  </span>
                  <span className="text-xs text-gray-500">
                    {option.usedBy ? `Used by ${option.usedBy}` : "Not used"}
                  </span>
                  <button
                    onClick={() =>
                      run(courseListAPI.setOptionVisible(option._id, !option.isActive))
                    }
                    aria-label={`${option.isActive ? "Hide" : "Show"} ${option.name}`}
                    title={option.isActive ? "Hide" : "Show"}
                    className="p-1.5 rounded text-gray-500 hover:bg-gray-100"
                  >
                    {option.isActive ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                  {option.usedBy === 0 && (
                    <button
                      onClick={() => setDeleting(option)}
                      aria-label={`Delete ${option.name}`}
                      title="Delete"
                      className="p-1.5 rounded text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {deleting && (
        <ConfirmDelete title="Delete from the list" onCancel={() => setDeleting(null)} onConfirm={handleDelete}>
          <p>Delete <strong>{deleting.name}</strong>? No course uses it.</p>
        </ConfirmDelete>
      )}
    </div>
  );
};

export default OptionManager;
