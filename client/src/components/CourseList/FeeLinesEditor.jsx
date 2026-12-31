// src/components/CourseList/FeeLinesEditor.jsx
// The fee table: one row for each fee, one column for each term.
import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { formatCurrency } from "../../utils/feeFormatter";

const MAX_TERMS = 6;

const toNumber = (value) => Number(value) || 0;

const inputClass =
  "w-full px-2 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500";

const FeeLinesEditor = ({ terms, feeLines, onChange }) => {
  const setTerm = (index, name) =>
    onChange({ terms: terms.map((t, i) => (i === index ? name : t)), feeLines });

  const addTerm = () =>
    onChange({
      terms: [...terms, `Term ${terms.length + 1}`],
      feeLines: feeLines.map((l) => ({ ...l, amounts: [...l.amounts, ""] })),
    });

  const removeTerm = (index) =>
    onChange({
      terms: terms.filter((_, i) => i !== index),
      feeLines: feeLines.map((l) => ({
        ...l,
        amounts: l.amounts.filter((_, i) => i !== index),
      })),
    });

  const setLine = (index, changes) =>
    onChange({
      terms,
      feeLines: feeLines.map((l, i) => (i === index ? { ...l, ...changes } : l)),
    });

  const setAmount = (lineIndex, termIndex, amount) =>
    setLine(lineIndex, {
      amounts: feeLines[lineIndex].amounts.map((a, i) => (i === termIndex ? amount : a)),
    });

  const addLine = () =>
    onChange({
      terms,
      feeLines: [...feeLines, { name: "", amounts: terms.map(() => "") }],
    });

  const removeLine = (index) =>
    onChange({ terms, feeLines: feeLines.filter((_, i) => i !== index) });

  const lineTotal = (line) => line.amounts.reduce((sum, a) => sum + toNumber(a), 0);
  const termTotal = (index) =>
    feeLines.reduce((sum, l) => sum + toNumber(l.amounts[index]), 0);

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[35rem] text-sm">
          <thead>
            <tr className="text-left text-gray-600">
              <th className="py-2 pr-2 font-medium">Fee</th>
              {terms.map((term, i) => (
                <th key={i} className="py-2 pr-2 font-medium w-36">
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={term}
                      maxLength={30}
                      onChange={(e) => setTerm(i, e.target.value)}
                      aria-label={`Name of payment ${i + 1}`}
                      className={inputClass}
                    />
                    {terms.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTerm(i)}
                        aria-label={`Remove ${term}`}
                        title="Remove this term"
                        className="p-1 rounded text-gray-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th className="py-2 pr-2 font-medium text-right w-28">Total</th>
              <th className="w-8"></th>
            </tr>
          </thead>
          <tbody>
            {feeLines.map((line, i) => (
              <tr key={i}>
                <td className="py-1 pr-2">
                  <input
                    type="text"
                    value={line.name}
                    maxLength={80}
                    onChange={(e) => setLine(i, { name: e.target.value })}
                    aria-label={`Name of fee ${i + 1}`}
                    placeholder="Such as Tuition"
                    className={inputClass}
                  />
                </td>
                {line.amounts.map((amount, t) => (
                  <td key={t} className="py-1 pr-2">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={amount}
                      onChange={(e) => setAmount(i, t, e.target.value)}
                      aria-label={`${line.name || "Fee"}, ${terms[t]}`}
                      placeholder="0"
                      className={`${inputClass} text-right`}
                    />
                  </td>
                ))}
                <td className="py-1 pr-2 text-right text-gray-700 whitespace-nowrap">
                  {formatCurrency(lineTotal(line))}
                </td>
                <td className="py-1">
                  <button
                    type="button"
                    onClick={() => removeLine(i)}
                    aria-label={`Remove ${line.name || "fee"}`}
                    title="Remove this fee"
                    className="p-1 rounded text-gray-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-gray-200 font-semibold text-gray-900">
              <td className="py-2 pr-2">Total</td>
              {terms.map((_, i) => (
                <td key={i} className="py-2 pr-2 text-right whitespace-nowrap">
                  {formatCurrency(termTotal(i))}
                </td>
              ))}
              <td className="py-2 pr-2 text-right whitespace-nowrap">
                {formatCurrency(feeLines.reduce((sum, l) => sum + lineTotal(l), 0))}
              </td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="flex gap-3 mt-3">
        <button
          type="button"
          onClick={addLine}
          className="inline-flex items-center text-sm font-medium text-purple-700 hover:text-purple-900"
        >
          <Plus className="w-4 h-4 mr-1" /> Add fee
        </button>
        {terms.length < MAX_TERMS && (
          <button
            type="button"
            onClick={addTerm}
            className="inline-flex items-center text-sm font-medium text-purple-700 hover:text-purple-900"
          >
            <Plus className="w-4 h-4 mr-1" /> Add term
          </button>
        )}
      </div>
    </div>
  );
};

export default FeeLinesEditor;
