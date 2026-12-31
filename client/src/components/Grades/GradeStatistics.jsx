// src/components/Grades/GradeStatistics.jsx
// What a list of grades adds up to, for a course or for one student.

import React from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Award, CheckCircle, Percent, TrendingDown, TrendingUp } from 'lucide-react';
import { getAdmissionNumber } from '../../utils/admissionNumber';
import { AXIS, BLUE, GRID, SURFACE, TICK } from '../../utils/chartColors';
import { nameDay } from '../../utils/days';
import { CARD } from '../../utils/feesStyles';
import { PASS_MARK, getLetterBadge, summariseGrades } from '../../utils/grades';
import { Badge, Card, Empty, Figures } from '../Common/PageKit';
import { Tip } from '../Dashboard/DashboardCharts';
import Figure from '../Dashboard/Figure';
import { Person, Progress } from '../Fees/FeesKit';

const TOP = 5;
const percent = (value) => `${Math.round(value)}%`;
const times = (count) => `${count} ${count === 1 ? 'grade' : 'grades'}`;

const OverTime = ({ days }) => (days.length < 2 ? (
  <p className="py-10 text-center text-sm text-gray-500">Grades from at least two days are needed to show a change.</p>
) : (
  <div className="h-64">
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={days} margin={{ top: 8, right: 24, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="day" tickFormatter={day => nameDay(day, { month: 'short', day: 'numeric' })} tick={TICK} tickLine={false} axisLine={AXIS} minTickGap={12} />
        <YAxis domain={[0, 100]} tickFormatter={value => `${value}%`} tick={TICK} tickLine={false} axisLine={false} width={44} />
        <Tooltip content={<Tip title={row => nameDay(row.day)} getLines={row => [['Average', `${row.average}%`, BLUE], ['Grades', row.count]]} />} />
        <Line
          type="linear" dataKey="average" isAnimationActive={false} stroke={BLUE} strokeWidth={2.5}
          dot={{ r: 4, fill: SURFACE, stroke: BLUE, strokeWidth: 2 }} activeDot={{ r: 6, fill: BLUE, stroke: SURFACE, strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  </div>
));

const GradeStatistics = ({ grades, showStudents }) => {
  if (!grades.length) return <section className={CARD}><Empty icon={Award} title="No grades yet">Totals and charts appear once grades are recorded.</Empty></section>;
  const { average, highest, lowest, passed, count, letters, types, days, students } = summariseGrades(grades);
  return (
    <div className="space-y-5">
      <Figures count={4}>
        <Figure isMain icon={Percent} label="Average" value={percent(average)} note={`From ${times(count)}`} />
        <Figure icon={CheckCircle} color="bg-emerald-50 text-emerald-700" label="Passed" value={percent((passed / count) * 100)} note={`${passed} of ${count} at ${PASS_MARK}% or more`} />
        <Figure icon={TrendingUp} color="bg-blue-50 text-blue-700" label="Highest" value={percent(highest)} note="Best grade" />
        <Figure icon={TrendingDown} color="bg-orange-50 text-orange-700" label="Lowest" value={percent(lowest)} note="Weakest grade" />
      </Figures>
      <div className="grid lg:grid-cols-3 gap-5">
        <Card title="Average over time" note="By the day of the assessment" className="lg:col-span-2"><OverTime days={days} /></Card>
        <Card title="Letter grades">
          <ul className="space-y-4">
            {letters.map(({ letter, count: having }) => (
              <li key={letter} className="flex items-center gap-3 text-sm">
                <Badge {...getLetterBadge(letter)} />
                <Progress value={(having / count) * 100} label={`Grades of ${letter}`} className="flex-1" />
                <span className="w-6 text-right font-medium text-gray-900">{having}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className={`grid gap-5 items-start ${showStudents ? 'lg:grid-cols-2' : ''}`}>
        <Card title="By type of assessment">
          <ul className="space-y-4">
            {types.map(type => (
              <li key={type.name} className="text-sm">
                <div className="flex justify-between gap-3"><span className="text-gray-900">{type.name}</span><span className="text-gray-500">{times(type.count)}</span></div>
                <Progress value={type.average} label={`Average for ${type.name}`} className="mt-1.5" />
              </li>
            ))}
          </ul>
        </Card>
        {showStudents && (
          <Card title="Highest averages">
            <ul className="space-y-4">
              {students.slice(0, TOP).map(row => (
                <li key={row.id} className="flex items-center justify-between gap-3">
                  <Person name={row.student.user?.name} note={`${getAdmissionNumber(row.student, grades[0].course)} · ${times(row.count)}`} />
                  <span className="font-semibold text-gray-900">{percent(row.average)}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
};

export default GradeStatistics;
