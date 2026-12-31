// src/components/Fees/IntakeCourseComparison.jsx
// Fee Reports: how the intakes compare, and what each course brings in.

import React, { useState } from 'react';
import { BookOpen, CalendarDays, Table } from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, LabelList, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import { formatCurrency } from '../../utils/feeFormatter';
import { compareCourses, compareIntakes } from '../../utils/feeReportUtils';

// Told apart by colour-blind readers too
const COLLECTED = '#059669';
const OWED = '#ea580c';
const TEXT = '#4b5563';
const ROWS_SHOWN = 10;

// 26,500 as 26.5K, so figures fit above the bars
const compact = (amount) => {
  if (amount >= 1000000) return `${Math.round(amount / 10000) / 100}M`;
  if (amount >= 1000) return `${Math.round(amount / 100) / 10}K`;
  return String(amount);
};

// With more intakes than fit, start at the latest
const scrollToEnd = (element) => {
  if (element) element.scrollLeft = element.scrollWidth;
};

const Section = ({ icon, title, note, children }) => {
  const Icon = icon;
  return (
    <section className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
      <div className="px-6 py-4 bg-gray-50">
        <h2 className="font-medium text-gray-900 flex items-center">
          <Icon className="w-5 h-5 mr-2 text-green-600 flex-shrink-0" />
          {title}
        </h2>
        {note && <p className="text-sm text-gray-500 mt-1">{note}</p>}
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </section>
  );
};

const FiguresTooltip = ({ active, payload, name, totalCollected }) => {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  const lines = [
    ['Students', row.students],
    ['Expected', formatCurrency(row.expected)],
    ['Collected', formatCurrency(row.collected), COLLECTED],
    ['Still owed', formatCurrency(row.owed), OWED],
    totalCollected > 0 && ['Share of all collected', `${Math.round((row.collected / totalCollected) * 100)}%`]
  ].filter(Boolean);

  return (
    <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg text-xs">
      <p className="text-sm font-medium text-gray-900 mb-2">{row[name]}</p>
      {lines.map(([label, value, color]) => (
        <p key={label} className="flex items-center justify-between gap-6 text-gray-600 mb-1">
          <span className="flex items-center">
            {color && <span className="w-2.5 h-2.5 rounded-sm mr-1.5" style={{ background: color }} />}
            {label}
          </span>
          <span className="font-medium text-gray-900">{value}</span>
        </p>
      ))}
    </div>
  );
};

// The top of the bar is rounded, and a thin gap separates its two parts
const CollectedBar = (props) => <Rectangle {...props} radius={props.payload.owed > 0 ? 0 : [4, 4, 0, 0]} />;
const OwedBar = (props) => (props.height > 2
  ? <Rectangle {...props} height={props.height - 2} radius={[4, 4, 0, 0]} />
  : null);

const IntakeChart = ({ data }) => (
  <>
    <div className="flex justify-center gap-6 mb-2 text-sm text-gray-700">
      {[['Collected', COLLECTED], ['Still owed', OWED]].map(([label, color]) => (
        <span key={label} className="flex items-center">
          <span className="w-3 h-3 rounded-sm mr-2" style={{ background: color }} />
          {label}
        </span>
      ))}
    </div>
    <div ref={scrollToEnd} className="overflow-x-auto">
      <div className="h-72" style={{ minWidth: data.length * 58 + 60 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 24, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#e5e7eb" />
            <XAxis dataKey="intake" interval={0} tick={{ fontSize: 12, fill: TEXT }} tickLine={false} axisLine={{ stroke: '#d1d5db' }}
              tickFormatter={label => label.replace(/^(\w{3})\w*/, '$1')} />
            <YAxis tickFormatter={compact} tick={{ fontSize: 12, fill: TEXT }} tickLine={false} axisLine={false} width={48} />
            <Tooltip cursor={{ fill: '#f3f4f6' }} content={<FiguresTooltip name="intake" />} />
            <Bar dataKey="collected" name="Collected" stackId="fees" fill={COLLECTED} barSize={24} shape={CollectedBar} />
            <Bar dataKey="owed" name="Still owed" stackId="fees" fill={OWED} barSize={24} shape={OwedBar}>
              <LabelList dataKey="expected" position="top" formatter={compact} fill="#111827" fontSize={12} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  </>
);

const CourseChart = ({ data }) => (
  <div style={{ height: data.length * 48 + 16 }}>
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 84, left: 0, bottom: 0 }}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="course" width={130} interval={0} tick={{ fontSize: 12, fill: TEXT }} tickLine={false} axisLine={{ stroke: '#d1d5db' }} />
        <Tooltip
          cursor={{ fill: '#f3f4f6' }}
          content={<FiguresTooltip name="course" totalCollected={data.reduce((sum, row) => sum + row.collected, 0)} />}
        />
        <Bar dataKey="collected" name="Collected" fill={COLLECTED} barSize={20} radius={[0, 4, 4, 0]}>
          <LabelList dataKey="collected" position="right" formatter={formatCurrency} fill="#111827" fontSize={12} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  </div>
);

const COLUMNS = [
  ['Expected', 'expected'],
  ['Collected', 'collected'],
  ['Still owed', 'owed'],
  ['Unpaid by those who left', 'lost']
];

const FiguresTable = ({ rows, totalStudents }) => {
  const [showAll, setShowAll] = useState(false);
  const cell = 'px-4 py-3 text-right whitespace-nowrap';

  return (
    <>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm divide-y divide-gray-200">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Intake</th>
              <th className="px-4 py-3 text-left font-medium">Course</th>
              <th className="px-4 py-3 text-right font-medium">Students</th>
              {COLUMNS.map(([label]) => <th key={label} className="px-4 py-3 text-right font-medium">{label}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 text-gray-900">
            {rows.slice(0, showAll ? rows.length : ROWS_SHOWN).map(row => (
              <tr key={row.courseId} className="hover:bg-gray-50">
                <td className="px-4 py-3 whitespace-nowrap font-medium">{row.intake}</td>
                <td className="px-4 py-3">{row.course}</td>
                <td className={cell}>{row.students}</td>
                {COLUMNS.map(([, key]) => <td key={key} className={cell}>{formatCurrency(row[key])}</td>)}
              </tr>
            ))}
          </tbody>
          <tfoot className="font-semibold text-gray-900 bg-gray-50">
            <tr>
              <td className="px-4 py-3" colSpan={2}>Total</td>
              <td className={cell}>{totalStudents}</td>
              {COLUMNS.map(([, key]) => (
                <td key={key} className={cell}>{formatCurrency(rows.reduce((sum, row) => sum + row[key], 0))}</td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      {rows.length > ROWS_SHOWN && (
        <button
          type="button"
          onClick={() => setShowAll(!showAll)}
          className="mt-4 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          {showAll ? 'Show fewer' : `Show all ${rows.length}`}
        </button>
      )}
    </>
  );
};

// `rows` come from getIntakeRows
const IntakeCourseComparison = ({ rows, totalStudents }) => {
  if (!rows.length) {
    return (
      <p className="bg-white rounded-xl shadow-sm border border-gray-200 py-16 text-center text-gray-500">
        No students match what you chose
      </p>
    );
  }
  return (
    <>
      <Section icon={CalendarDays} title="Intake Comparison" note="The figure above each bar is the fees expected from that intake.">
        <IntakeChart data={compareIntakes(rows)} />
      </Section>
      <Section icon={BookOpen} title="Income by Course" note="Fees collected so far for each course.">
        <CourseChart data={compareCourses(rows)} />
      </Section>
      <Section icon={Table} title="The Figures">
        <FiguresTable rows={rows} totalStudents={totalStudents} />
      </Section>
    </>
  );
};

export default IntakeCourseComparison;
