// src/utils/grades.js
import { getDay, nameDay } from './days';

export const PASS_MARK = 60;

export const ASSESSMENT_TYPES = [
  ['quiz', 'Quiz'], ['assignment', 'Assignment'], ['midterm', 'Midterm exam'], ['final', 'Final exam'],
  ['project', 'Project'], ['participation', 'Participation'], ['lab', 'Lab work'], ['presentation', 'Presentation']
];
export const nameType = (type) => ASSESSMENT_TYPES.find(([key]) => key === type)?.[1] || type;

export const TERMS = ['Term 1', 'Term 2', 'Term 3', 'Final', 'Summer'];

/** Two years back to two years on, and any other year already used, such as "2026-2027" */
export const getAcademicYears = (used = '') => {
  const now = new Date().getFullYear();
  const years = [-2, -1, 0, 1, 2].map(step => `${now + step}-${now + step + 1}`);
  return used && !years.includes(used) ? [used, ...years] : years;
};
export const nameYear = (year) => (year || '').replace('-', '/');

// The same steps the server uses
const LETTERS = [
  [97, 'A+'], [93, 'A'], [90, 'A-'], [87, 'B+'], [83, 'B'], [80, 'B-'], [77, 'C+'], [73, 'C'], [70, 'C-'], [67, 'D+'], [63, 'D'], [60, 'D-']
];
export const getLetter = (percentage) => LETTERS.find(([least]) => percentage >= least)?.[1] || 'F';

const COLORS = {
  A: 'bg-green-100 text-green-800', B: 'bg-blue-100 text-blue-800', C: 'bg-yellow-100 text-yellow-800',
  D: 'bg-orange-100 text-orange-800', F: 'bg-red-100 text-red-800'
};
export const getLetterBadge = (letter) => ({ label: letter || '–', color: COLORS[letter?.[0]] || 'bg-gray-100 text-gray-700' });

export const getPublishedBadge = (isPublished) => (isPublished
  ? { label: 'Published', color: 'bg-green-100 text-green-800' }
  : { label: 'Draft', color: 'bg-gray-100 text-gray-700' });

const average = (grades) => grades.reduce((sum, grade) => sum + (grade.percentage || 0), 0) / grades.length;

const groupBy = (grades, getKey) => {
  const groups = new Map();
  grades.forEach(grade => {
    const key = getKey(grade);
    groups.set(key, [...(groups.get(key) || []), grade]);
  });
  return [...groups.entries()];
};

/** Everything the statistics show. `grades` must not be empty. */
export const summariseGrades = (grades) => {
  const marks = grades.map(grade => grade.percentage || 0);
  return {
    average: average(grades),
    highest: Math.max(...marks),
    lowest: Math.min(...marks),
    passed: marks.filter(mark => mark >= PASS_MARK).length,
    count: grades.length,
    letters: Object.keys(COLORS).map(letter => ({ letter, count: grades.filter(grade => grade.letterGrade?.[0] === letter).length })),
    types: groupBy(grades, grade => grade.assessmentType)
      .map(([type, group]) => ({ name: nameType(type), average: average(group), count: group.length }))
      .sort((a, b) => b.average - a.average),
    days: groupBy(grades, grade => getDay(grade.assessmentDate))
      .map(([day, group]) => ({ day, label: nameDay(day, { month: 'short', day: 'numeric' }), average: Math.round(average(group) * 10) / 10, count: group.length }))
      .sort((a, b) => a.day.localeCompare(b.day)),
    students: groupBy(grades.filter(grade => grade.student?._id), grade => grade.student._id)
      .map(([id, group]) => ({ id, student: group[0].student, average: average(group), count: group.length }))
      .sort((a, b) => b.average - a.average)
  };
};
