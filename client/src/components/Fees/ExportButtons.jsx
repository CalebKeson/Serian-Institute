// src/components/Fees/ExportButtons.jsx

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Download, FileText, FileSpreadsheet, Printer, Loader, X } from 'lucide-react';
import { exportToCSV, exportToExcel, exportToPDF, printReport, formatValue } from '../../utils/exportUtils';
import toast from 'react-hot-toast';

const FORMATS = {
  excel: { label: 'Excel', icon: FileSpreadsheet },
  pdf: { label: 'PDF', icon: FileText },
  csv: { label: 'CSV', icon: FileText },
  print: { label: 'Print', icon: Printer }
};

const BUTTON_STYLES = {
  default: 'inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
  icon: 'p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors'
};

// The columns left out last time, for each kind of report, on this computer
const storageKey = (columns) => `export-columns:${columns.map(c => c.header).join('|')}`;
const readHidden = (columns) => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(columns)));
    if (Array.isArray(saved)) return saved;
  } catch { /* nothing usable saved */ }
  return columns.filter(c => c.optional).map(c => c.header);
};

const getDate = (row) => row.paymentDate || row.date || row.createdAt;

/**
 * The export button and the window where the columns and the format are chosen.
 *
 * config        { title, columns, summaryFields } - see utils/exportConfigs.js
 * data          the records already on the page
 * loadData      instead of data: fetches every record, for pages that show a few at a time.
 *               Returns the records, or { data, summary }
 * includeDateRange  let the user narrow the records to a period
 * period        the period the records already cover, printed on the report
 */
const ExportButtons = ({
  data = [],
  loadData,
  config,
  filename = 'export',
  includeDateRange = false,
  period = '',
  buttonStyle = 'default',
  buttonText = 'Export',
  customSummaryData = null,
  disabled = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [format, setFormat] = useState('excel');
  const [hidden, setHidden] = useState([]);
  const [dates, setDates] = useState({ from: '', to: '' });
  const [isExporting, setIsExporting] = useState(false);

  const { columns, title = 'Report', summaryFields = [] } = config;
  const chosen = columns.filter(c => !hidden.includes(c.header));

  const open = () => {
    setHidden(readHidden(columns));
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === 'Escape' && setIsOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const chooseHidden = (next) => {
    setHidden(next);
    try {
      localStorage.setItem(storageKey(columns), JSON.stringify(next));
    } catch { /* storage is off: the choice lasts until the window closes */ }
  };

  const toggle = (header) =>
    chooseHidden(hidden.includes(header) ? hidden.filter(h => h !== header) : [...hidden, header]);

  const inPeriod = (row) => {
    if (!includeDateRange || (!dates.from && !dates.to) || !getDate(row)) return true;
    const day = new Date(getDate(row)).toLocaleDateString('en-CA'); // 2025-06-30, in local time
    return (!dates.from || day >= dates.from) && (!dates.to || day <= dates.to);
  };

  const getSummary = (figures) => Object.fromEntries(summaryFields.map(field => {
    const value = figures?.[field.value] ?? field.value;
    if (field.format === 'currency') return [field.label, `KSh ${(Number(value) || 0).toLocaleString()}`];
    if (field.format === 'percentage') return [field.label, `${Math.round(Number(value) || 0)}%`];
    return [field.label, formatValue(value)];
  }));

  const getPeriod = () => {
    if (!includeDateRange || (!dates.from && !dates.to)) return period;
    const show = (day) => formatValue(day, 'date');
    if (!dates.to) return `from ${show(dates.from)}`;
    return dates.from ? `${show(dates.from)} to ${show(dates.to)}` : `up to ${show(dates.to)}`;
  };

  const handleExport = async () => {
    // Opened now, while it still counts as the user's click
    const printWindow = format === 'print' ? window.open('', '_blank', 'width=1150,height=800,scrollbars=yes') : null;
    if (format === 'print' && !printWindow) {
      toast.error('Allow pop-ups for this site to print');
      return;
    }

    setIsExporting(true);
    try {
      const loaded = loadData ? await loadData() : data;
      const all = Array.isArray(loaded) ? loaded : loaded.data;
      const rows = all.filter(inPeriod);
      if (!rows.length) {
        printWindow?.close();
        toast.error('No records to export');
        return;
      }

      const report = {
        columns: chosen,
        rows,
        title,
        filename,
        summary: getSummary(loaded.summary || customSummaryData),
        period: getPeriod()
      };
      if (format === 'csv') exportToCSV(report);
      else if (format === 'excel') exportToExcel(report);
      else if (format === 'pdf') exportToPDF(report);
      else printReport(report, printWindow);

      if (format !== 'print') toast.success(`${rows.length} ${rows.length === 1 ? 'record' : 'records'} exported`);
      setIsOpen(false);
    } catch (error) {
      console.error('Export error:', error);
      printWindow?.close();
      toast.error('Could not export the report');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={disabled}
        title={buttonStyle === 'icon' ? buttonText : undefined}
        aria-label={buttonStyle === 'icon' ? buttonText : undefined}
        className={BUTTON_STYLES[buttonStyle] || BUTTON_STYLES.default}
      >
        <Download className={buttonStyle === 'icon' ? 'w-4 h-4' : 'w-4 h-4 mr-2'} />
        {buttonStyle !== 'icon' && buttonText}
      </button>

      {isOpen && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setIsOpen(false)}
        >
          <div role="dialog" aria-modal="true" aria-label="Export" className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white rounded-xl shadow-xl">
            <div className="flex items-start justify-between px-5 py-4 border-b border-gray-200">
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-gray-900">Export</h3>
                <p className="text-sm text-gray-500 truncate">{title}</p>
              </div>
              <button type="button" onClick={() => setIsOpen(false)} aria-label="Close" className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-4 space-y-5 overflow-y-auto">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-gray-900">
                    Columns <span className="font-normal text-gray-500">({chosen.length} of {columns.length})</span>
                  </p>
                  <div className="flex space-x-3 text-sm">
                    <button type="button" onClick={() => chooseHidden([])} className="text-blue-700 hover:underline">All</button>
                    <button type="button" onClick={() => chooseHidden(columns.map(c => c.header))} className="text-gray-500 hover:underline">None</button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 border border-gray-200 rounded-lg p-3">
                  {columns.map(col => (
                    <label key={col.header} className="flex items-center py-1 text-sm text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!hidden.includes(col.header)}
                        onChange={() => toggle(col.header)}
                        className="w-4 h-4 mr-2.5 flex-shrink-0 accent-blue-600"
                      />
                      {col.header}
                    </label>
                  ))}
                </div>
              </div>

              {includeDateRange && (
                <div>
                  <p className="text-sm font-medium text-gray-900 mb-2">
                    Dates <span className="font-normal text-gray-500">(leave empty for all)</span>
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[['from', 'From'], ['to', 'To']].map(([key, label]) => (
                      <label key={key} className="text-xs text-gray-500">
                        {label}
                        <input
                          type="date"
                          value={dates[key]}
                          onChange={(e) => setDates({ ...dates, [key]: e.target.value })}
                          className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="text-sm font-medium text-gray-900 mb-2">Format</p>
                <div className="grid grid-cols-4 gap-2">
                  {Object.entries(FORMATS).map(([key, { label, icon: Icon }]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFormat(key)}
                      aria-pressed={format === key}
                      className={`flex items-center justify-center px-2 py-2 rounded-lg text-sm font-medium border transition-colors ${
                        format === key ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Icon className="w-4 h-4 mr-1.5" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 px-5 py-4 border-t border-gray-200">
              {!chosen.length && <p className="mr-auto text-sm text-red-600">Choose at least one column</p>}
              <button type="button" onClick={() => setIsOpen(false)} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExport}
                disabled={isExporting || !chosen.length}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isExporting && <Loader className="w-4 h-4 mr-2 animate-spin" />}
                {format === 'print' ? 'Print' : 'Export'}
              </button>
            </div>
          </div>
        </div>,
        document.getElementById('page') || document.body
      )}
    </>
  );
};

export default ExportButtons;
