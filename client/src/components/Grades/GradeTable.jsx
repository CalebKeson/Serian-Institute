// src/components/Grades/GradeTable.jsx
// A list of grades to search and filter. Opening one shows who marked it and why.

import React, { useState } from 'react';
import { Award, ChevronDown, ChevronUp, Edit, Trash2 } from 'lucide-react';
import { getAdmissionNumber } from '../../utils/admissionNumber';
import { nameDay } from '../../utils/days';
import { CARD, ICON_BUTTON, SELECT, TABLE, TD, TH } from '../../utils/feesStyles';
import { ASSESSMENT_TYPES, TERMS, getLetterBadge, getPublishedBadge, nameType, nameYear } from '../../utils/grades';
import { usePages } from '../../utils/usePages';
import { Badge, Empty, Facts } from '../Common/PageKit';
import { Pager, Person, SearchBox, SortHeading } from '../Fees/FeesKit';

const SORTS = {
  student: grade => grade.student?.user?.name?.toLowerCase() || '',
  assessment: grade => grade.assessmentName.toLowerCase(),
  percentage: grade => grade.percentage || 0,
  date: grade => grade.assessmentDate
};

const matches = (grade, term) => [
  grade.student?.user?.name, getAdmissionNumber(grade.student, grade.course), grade.assessmentName, grade.course?.name
].some(text => text?.toLowerCase().includes(term));

/**
 * showStudent  for a list covering several students; otherwise the course is named
 * canChange    whether this person may edit or delete a grade
 * selected     ids ticked for publishing, with onSelect; leave out for no tick boxes
 */
const GradeTable = ({ grades, showStudent, showDrafts, canChange, onEdit, onDelete, selected, onSelect }) => {
  const [typed, setTyped] = useState('');
  const [filters, setFilters] = useState({ assessmentType: '', term: '', academicYear: '' });
  const [sort, setSort] = useState({ key: 'date', isDown: true });
  const [open, setOpen] = useState('');

  const term = typed.trim().toLowerCase();
  const rows = grades
    .filter(grade => Object.entries(filters).every(([key, value]) => !value || grade[key] === value) && (!term || matches(grade, term)))
    .sort((a, b) => {
      const [first, second] = [SORTS[sort.key](a), SORTS[sort.key](b)];
      return (first < second ? -1 : first > second ? 1 : 0) * (sort.isDown ? -1 : 1);
    });
  const { shown, pager } = usePages(rows);
  const years = [...new Set(grades.map(grade => grade.academicYear))].sort();
  const drafts = rows.filter(grade => !grade.isPublished).map(grade => grade._id);
  const areAllTicked = drafts.length > 0 && drafts.every(id => selected?.includes(id));
  const columns = 6 + (selected ? 1 : 0) + (showDrafts ? 1 : 0);

  const filter = (name, label, options) => (
    <select
      aria-label={label} value={filters[name]} className={SELECT}
      onChange={event => setFilters(previous => ({ ...previous, [name]: event.target.value }))}
    >
      <option value="">{label}</option>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  );
  const heading = { sort, onSort: setSort };

  return (
    <section className={`${CARD} overflow-hidden`}>
      <div className="p-5 flex flex-wrap gap-3">
        <SearchBox value={typed} onChange={setTyped} placeholder={showStudent ? 'Search by student or assessment' : 'Search by course or assessment'} className="w-full sm:w-72" />
        {filter('assessmentType', 'All types', ASSESSMENT_TYPES)}
        {filter('term', 'All terms', TERMS.map(name => [name, name]))}
        {filter('academicYear', 'All years', years.map(year => [year, nameYear(year)]))}
      </div>
      {!rows.length ? (
        <Empty icon={Award} title={grades.length ? 'No grades match' : 'No grades yet'}>{grades.length > 0 && 'Try another name or filter.'}</Empty>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className={TABLE}>
              <thead className="bg-gray-50 border-y border-gray-200">
                <tr>
                  {selected && (
                    <th scope="col" className={`${TH} !pl-5 w-10`}>
                      <input
                        type="checkbox" aria-label="Tick every draft" checked={areAllTicked} disabled={!drafts.length}
                        onChange={() => onSelect(areAllTicked ? [] : drafts)} className="h-4 w-4 accent-blue-600 align-middle"
                      />
                    </th>
                  )}
                  {showStudent ? <SortHeading label="Student" field="student" className="!pl-5" {...heading} /> : <th scope="col" className={`${TH} !pl-5`}>Course</th>}
                  <SortHeading label="Assessment" field="assessment" {...heading} />
                  <SortHeading label="Score" field="percentage" isRight {...heading} />
                  <th scope="col" className={TH}>Grade</th>
                  <SortHeading label="Date" field="date" {...heading} />
                  {showDrafts && <th scope="col" className={TH}>Status</th>}
                  <th scope="col" className={`${TH} !pr-5`}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {shown.map(grade => {
                  const isOpen = open === grade._id;
                  const Arrow = isOpen ? ChevronUp : ChevronDown;
                  const name = showStudent ? grade.student?.user?.name : grade.course?.name;
                  const label = `${grade.assessmentName}, ${name}`;
                  return (
                    <React.Fragment key={grade._id}>
                      <tr>
                        {selected && (
                          <td className={`${TD} !pl-5`}>
                            {!grade.isPublished && (
                              <input
                                type="checkbox" aria-label={`Tick ${label}`} checked={selected.includes(grade._id)} className="h-4 w-4 accent-blue-600 align-middle"
                                onChange={() => onSelect(selected.includes(grade._id) ? selected.filter(id => id !== grade._id) : [...selected, grade._id])}
                              />
                            )}
                          </td>
                        )}
                        <td className={`${TD} !pl-5 min-w-52`}>
                          {showStudent ? <Person name={name} note={getAdmissionNumber(grade.student, grade.course)} /> : (
                            <><p className="font-medium text-gray-900">{name}</p><p className="text-xs text-gray-500">{grade.course?.courseCode}</p></>
                          )}
                        </td>
                        <td className={`${TD} min-w-40`}>
                          <p className="text-gray-900 break-words">{grade.assessmentName}</p>
                          <p className="text-xs text-gray-500">{nameType(grade.assessmentType)}</p>
                        </td>
                        <td className={`${TD} text-right whitespace-nowrap`}>
                          <p className="font-medium text-gray-900">{Math.round(grade.percentage || 0)}%</p>
                          <p className="text-xs text-gray-500">{grade.score} of {grade.maxScore}</p>
                        </td>
                        <td className={TD}><Badge {...getLetterBadge(grade.letterGrade)} /></td>
                        <td className={`${TD} whitespace-nowrap text-gray-700`}>{nameDay(grade.assessmentDate)}</td>
                        {showDrafts && <td className={TD}><Badge {...getPublishedBadge(grade.isPublished)} /></td>}
                        <td className={`${TD} !pr-5`}>
                          <div className="flex justify-end gap-1">
                            <button type="button" onClick={() => setOpen(isOpen ? '' : grade._id)} aria-expanded={isOpen} title="More" aria-label={`More about ${label}`} className={ICON_BUTTON}><Arrow className="w-4 h-4" /></button>
                            {onEdit && canChange(grade) && <button type="button" onClick={() => onEdit(grade)} title="Edit" aria-label={`Edit ${label}`} className={ICON_BUTTON}><Edit className="w-4 h-4" /></button>}
                            {onDelete && canChange(grade) && <button type="button" onClick={() => onDelete(grade)} title="Delete" aria-label={`Delete ${label}`} className={`${ICON_BUTTON} hover:!bg-red-50 hover:!text-red-700`}><Trash2 className="w-4 h-4" /></button>}
                          </div>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-gray-50">
                          <td colSpan={columns} className="px-5 py-4">
                            <Facts
                              columns="grid-cols-2 lg:grid-cols-4"
                              items={[
                                ['Term', `${grade.term}, ${nameYear(grade.academicYear)}`], ['Weight', `${grade.weight}×`],
                                ['Marked by', grade.gradedBy?.name], ['Recorded on', nameDay(grade.dateRecorded)],
                                ...(grade.comments ? [['Comments', grade.comments]] : [])
                              ]}
                            />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pager {...pager} />
        </>
      )}
    </section>
  );
};

export default GradeTable;
