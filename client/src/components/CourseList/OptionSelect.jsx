// src/components/CourseList/OptionSelect.jsx
// A dropdown whose last choice, "+ Add new", lets an admin add an entry on the spot.
import React, { useState } from "react";
import toast from "react-hot-toast";
import { courseListAPI, getErrorMessage } from "../../services/courseListAPI";

const ADD_NEW = "__add_new__";

const OptionSelect = ({ id, label, kind, options, value, onChange, onAdded }) => {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  // Hidden entries are left out, unless this course already uses one
  const choices = options.filter(
    (o) => o.kind === kind && (o.isActive || o._id === value),
  );

  const closeAdd = () => {
    setAdding(false);
    setName("");
  };

  const handleAdd = async () => {
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      const { data } = await courseListAPI.addOption(kind, name);
      onAdded(data.data);
      onChange(data.data._id);
      toast.success(data.message);
      closeAdd();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault(); // do not submit the course form
      handleAdd();
    }
    if (e.key === "Escape") closeAdd();
  };

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">
        {label} <span className="text-red-500">*</span>
      </label>
      <select
        id={id}
        value={adding ? ADD_NEW : value}
        onChange={(e) => {
          if (e.target.value === ADD_NEW) {
            setAdding(true);
          } else {
            closeAdd();
            onChange(e.target.value);
          }
        }}
        className="block w-full px-3 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
      >
        <option value="">Choose...</option>
        {choices.map((o) => (
          <option key={o._id} value={o._id}>
            {o.name}
            {o.isActive ? "" : " (hidden)"}
          </option>
        ))}
        <option value={ADD_NEW}>+ Add new</option>
      </select>

      {adding && (
        <div className="mt-2 flex gap-2">
          <input
            autoFocus
            type="text"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label={`New ${label.toLowerCase()}`}
            placeholder={`New ${label.toLowerCase()}`}
            className="flex-1 min-w-0 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
          />
          <button
            type="button"
            onClick={handleAdd}
            disabled={saving || !name.trim()}
            className="px-3 py-2 rounded-lg text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50"
          >
            Add
          </button>
          <button
            type="button"
            onClick={closeAdd}
            className="px-3 py-2 rounded-lg text-sm font-medium text-gray-700 border border-gray-300 hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
};

export default OptionSelect;
