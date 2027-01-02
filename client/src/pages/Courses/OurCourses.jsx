// src/pages/Courses/OurCourses.jsx
// The course list on the website. The search and the type are kept in the address,
// so that a link to them can be shared.

import React from 'react';
import { Link, useSearchParams } from 'react-router';
import { Award, ChevronDown, Clock, GraduationCap, SearchX } from 'lucide-react';
import { Empty } from '../../components/Common/PageKit';
import { LoadFailed, SearchBox } from '../../components/Fees/FeesKit';
import { Heading, Section } from '../../components/Public/PublicKit';
import SEO from '../../components/SEO/SEO';
import { publicAPI } from '../../services/publicAPI';
import { COLLEGE, SITE } from '../../utils/college';
import { CARD, PRIMARY, SECONDARY, SELECT } from '../../utils/feesStyles';
import { getTypeIcon, groupCourses, listTypes, nameGroup } from '../../utils/publicCourses';
import { useSection } from '../../utils/useSection';

const DETAILS = [['description', 'About'], ['breakdown', 'What you will learn'], ['requirements', 'What you need to bring']];

const Fact = ({ icon, label, children }) => {
  const Icon = icon;
  return <li className="flex items-start gap-2"><Icon className="w-4 h-4 mt-1 flex-shrink-0 text-gray-500" /><span className="min-w-0"><span className="sr-only">{label}: </span>{children}</span></li>;
};

const CourseCard = ({ group }) => {
  const Icon = getTypeIcon(group.type);
  const [first] = group.courses;
  const isLeveled = first.variantType === 'level';
  const details = DETAILS.filter(([key]) => first[key]);
  return (
    <li className={`${CARD} p-5 flex flex-col`}>
      <div className="flex items-start gap-3">
        <span className="h-11 w-11 rounded-xl flex items-center justify-center flex-shrink-0 bg-blue-50 text-blue-700"><Icon className="w-5 h-5" /></span>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-gray-900 break-words">{group.title}</h2>
          <p className="text-sm text-gray-600">{group.type}</p>
        </div>
      </div>
      <ul className="mt-4 space-y-2 text-base text-gray-700">
        <Fact icon={Clock} label="How long">{first.duration || 'Ask us how long'}{isLeveled && group.courses.length > 1 ? ' for each level' : ''}</Fact>
        {first.certification && <Fact icon={Award} label="Certificate">{first.certification === 'Institutional' ? 'College certificate' : first.certification}</Fact>}
        {!isLeveled && first.minimumQualification && <Fact icon={GraduationCap} label="To join">{first.minimumQualification === 'Open' ? 'Open to everyone' : `To join: ${first.minimumQualification}`}</Fact>}
      </ul>
      {isLeveled && (
        <dl className="mt-4 rounded-xl border border-gray-200 divide-y divide-gray-200 text-sm">
          {group.courses.map(({ _id, variant, minimumQualification }) => (
            <div key={_id} className="px-3 py-2 flex justify-between gap-3">
              <dt className="font-medium text-gray-900 whitespace-nowrap">Level {variant}</dt>
              <dd className="text-right text-gray-600">{minimumQualification || 'Ask us what you need'}</dd>
            </div>
          ))}
        </dl>
      )}
      {details.length > 0 && (
        <details className="group mt-4 text-base text-gray-700">
          <summary className="cursor-pointer list-none inline-flex items-center font-medium text-blue-700">More about it<ChevronDown className="w-4 h-4 ml-1 group-open:rotate-180" /></summary>
          {details.map(([key, label]) => (
            <div key={key} className="mt-3">
              <h3 className="text-sm font-semibold text-gray-900">{label}</h3>
              <p className="whitespace-pre-line break-words">{first[key]}</p>
            </div>
          ))}
        </details>
      )}
      <div className="mt-auto pt-5"><Link to={`/contact?${new URLSearchParams({ course: nameGroup(group) })}`} className={`${SECONDARY} w-full`}>Ask about this course</Link></div>
    </li>
  );
};

const Outline = () => (
  <div role="status" className="mt-8 grid md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
    <span className="sr-only">Loading the courses</span>
    {[0, 1, 2, 3, 4, 5].map(card => <div key={card} className="h-72 rounded-2xl bg-gray-200" />)}
  </div>
);

const OurCourses = () => {
  const { data: courses, failed, reload } = useSection(publicAPI.getCourses);
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const type = params.get('type') || '';

  const change = (name, value) => setParams(previous => {
    const next = new URLSearchParams(previous);
    if (value) next.set(name, value);
    else next.delete(name);
    return next;
  }, { replace: true, preventScrollReset: true });

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = groupCourses(courses || []).filter(group => {
    if (type && group.type !== type) return false;
    const text = [group.title, group.type, group.courses[0].name, group.courses[0].description, group.courses[0].breakdown].join(' ').toLowerCase();
    return words.every(word => text.includes(word));
  });

  return (
    <Section label="Our courses">
      <SEO
        title="Our courses" url={`${SITE}/our-courses`}
        description={`The courses at ${COLLEGE}: how long each takes, what you need to join, and the certificate you get.`}
      />
      <Heading isPage title="Our courses" note="How long each takes, what you need to join, and the certificate you get." />
      {failed ? <div className="mt-8"><LoadFailed onRetry={reload}>The courses could not be loaded.</LoadFailed></div> : (
        <>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <SearchBox value={search} onChange={text => change('search', text)} placeholder="Search the courses" className="sm:w-96" />
            <select value={type} onChange={event => change('type', event.target.value)} aria-label="Type of course" className={SELECT}>
              <option value="">All types</option>
              {listTypes(courses || []).map(({ type: name }) => <option key={name} value={name}>{name}</option>)}
            </select>
          </div>
          {!courses ? <Outline /> : shown.length ? (
            <ul className="mt-8 grid md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">{shown.map(group => <CourseCard key={group.key} group={group} />)}</ul>
          ) : (
            <div className={`${CARD} mt-8`}>
              <Empty icon={SearchX} title="No course matches">Try another word, or ask us about it.</Empty>
              <div className="pb-8 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => setParams({}, { replace: true, preventScrollReset: true })} className={SECONDARY}>Show all courses</button>
                <Link to="/contact" className={PRIMARY}>Ask us</Link>
              </div>
            </div>
          )}
        </>
      )}
    </Section>
  );
};

export default OurCourses;
