// src/pages/Landing/LandingPage.jsx
// The home page of the website.

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  ArrowRight, Award, BadgeCheck, Briefcase, Building2, Calendar, Clock, Mail, MapPin, Phone, Search, Target, Users, Wallet
} from 'lucide-react';
import EnquiryForm from '../../components/Enquiry/EnquiryForm';
import SourceTracker from '../../components/Enquiry/SourceTracker';
import { ButtonLink, Heading, Point, Section } from '../../components/Public/PublicKit';
import SEO from '../../components/SEO/SEO';
import { publicAPI } from '../../services/publicAPI';
import { ADDRESS, COLLEGE, EMAIL, EMAIL_LINK, HOURS, PHONE, PHONE_LINK, SCHEMA, SITE } from '../../utils/college';
import { CARD } from '../../utils/feesStyles';
import { getTypeIcon, listTypes } from '../../utils/publicCourses';
import { useSection } from '../../utils/useSection';

const REASONS = [
  [Users, 'Expert instructors', 'Learn from people with years of real work in their fields.'],
  [Target, 'Practical training', 'Hands-on learning in workshops and labs, because skills are built by doing.'],
  [BadgeCheck, 'Recognised courses', 'Certificates that employers across Kenya trust.'],
  [Calendar, 'Flexible schedules', 'Day and evening classes that fit around work and family.'],
  [Briefcase, 'Career support', 'Help with your CV and interviews, and links to employers.'],
  [Wallet, 'Affordable fees', 'Pay in instalments that ease the load.']
];
const BODIES = [[BadgeCheck, 'TVETA registered'], [Award, 'NITA accredited'], [BadgeCheck, 'NTSA approved']];

const Hero = ({ courses }) => {
  const navigate = useNavigate();
  const [typed, setTyped] = useState('');
  const search = (submit) => {
    submit.preventDefault();
    navigate(typed.trim() ? `/our-courses?${new URLSearchParams({ search: typed.trim() })}` : '/our-courses');
  };
  return (
    <section aria-label="Welcome" className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-20 grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
      <div className="min-w-0">
        <p className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 text-sm font-semibold text-blue-700">Applications are open</p>
        <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-gray-900 text-balance">Practical skills. Real careers.</h1>
        <p className="mt-5 text-lg text-gray-600">
          {courses ? `${courses.length} courses, from plumbing and electrical work to beauty, baking, computers and driving.` : 'Courses from plumbing and electrical work to beauty, baking, computers and driving.'} Taught by hand in Tuala, Ongata Rongai.
        </p>
        <form onSubmit={search} role="search" className="mt-7 flex gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              type="search" value={typed} onChange={event => setTyped(event.target.value)} aria-label="Search the courses" placeholder="What would you like to learn?"
              className="w-full h-12 pl-12 pr-3 bg-white border border-gray-300 rounded-xl text-base text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button type="submit" className="h-12 px-5 rounded-xl text-base font-semibold text-white bg-blue-600 hover:bg-blue-700">Search</button>
        </form>
        <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-3">
          {BODIES.map(([icon, name]) => {
            const Icon = icon;
            return <li key={name} className="flex items-center text-base font-medium text-gray-700"><Icon className="w-5 h-5 mr-2 text-emerald-600" />{name}</li>;
          })}
        </ul>
      </div>
      <img
        src="/images/Engineering.jpeg" alt="Students in helmets and gloves measuring pipes in the plumbing workshop" width="1280" height="960" fetchPriority="high"
        className="w-full aspect-[4/3] object-cover rounded-3xl border border-gray-200 shadow-lg"
      />
    </section>
  );
};

const Types = ({ courses, failed }) => {
  if (failed) return <div className="mt-8"><ButtonLink to="/contact" look="plain">Ask us about our courses</ButtonLink></div>;
  if (!courses) {
    return (
      <div role="status" className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        <span className="sr-only">Loading the courses</span>
        {Array.from({ length: 12 }, (_, card) => <div key={card} className="h-20 rounded-2xl bg-gray-200" />)}
      </div>
    );
  }
  return (
    <ul className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {listTypes(courses).map(({ type, count }) => {
        const Icon = getTypeIcon(type);
        return (
          <li key={type}>
            <Link to={`/our-courses?${new URLSearchParams({ type })}`} className="group h-full p-4 flex items-center gap-3 bg-white rounded-2xl border border-gray-200 shadow-sm hover:border-blue-400">
              <span className="h-11 w-11 rounded-xl flex items-center justify-center flex-shrink-0 bg-blue-50 text-blue-700"><Icon className="w-5 h-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-gray-900 group-hover:text-blue-700">{type}</span>
                <span className="block text-sm text-gray-600">{count} course{count === 1 ? '' : 's'}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
};

const Reach = ({ icon, children }) => {
  const Icon = icon;
  return <li className="flex items-start gap-3 text-base text-gray-700"><Icon className="w-5 h-5 mt-0.5 flex-shrink-0 text-blue-700" /><span className="min-w-0">{children}</span></li>;
};

const LandingPage = () => {
  const { data: courses, failed } = useSection(publicAPI.getCourses);
  return (
    <>
      <SEO
        title="Practical courses in Ongata Rongai" url={`${SITE}/`} schema={SCHEMA}
        description={`${COLLEGE} in Tuala, Ongata Rongai teaches plumbing, electrical work, beauty, hairdressing, baking, caregiving, computers and driving.`}
      />
      <SourceTracker />
      <Hero courses={courses} />

      <Section label="Courses" isTinted>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <Heading title="What you can learn" note="Trade courses in three levels, and short courses that take one or two months." />
          <ButtonLink to="/our-courses" look="plain">See all courses<ArrowRight className="w-4 h-4 ml-2" /></ButtonLink>
        </div>
        <Types courses={courses} failed={failed} />
      </Section>

      <Section label="About us" className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
        <div className="grid grid-cols-2 gap-4">
          <img src="/images/DrivingSchool.jpeg" alt="An instructor explaining road markings on a model town" loading="lazy" width="1280" height="960" className="w-full aspect-[3/4] object-cover rounded-2xl" />
          <img src="/images/Computer.jpeg" alt="Students working on laptops in the computer class" loading="lazy" width="1280" height="960" className="mt-10 w-full aspect-[3/4] object-cover rounded-2xl" />
        </div>
        <div>
          <Heading title={`Welcome to ${COLLEGE}`} note="We train people with hands-on skills, real work, and the confidence to build a career. What you learn in class is what employers are looking for." />
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink to="/about/tveta-accreditation" look="plain">Our accreditation</ButtonLink>
            <ButtonLink href={PHONE_LINK} look="plain" icon={Phone}>{PHONE}</ButtonLink>
          </div>
        </div>
      </Section>

      <Section label="Why choose us" isTinted>
        <Heading title="Why students choose us" />
        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {REASONS.map(([icon, title, text]) => <Point key={title} icon={icon} title={title}>{text}</Point>)}
        </div>
      </Section>

      <Section id="enquiry" label="Ask us" className="grid lg:grid-cols-5 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-2">
          <Heading title="Ask us anything" note="About a course, joining or fees. Our admissions team will get back to you." />
          <ul className="mt-7 space-y-4">
            <Reach icon={Phone}><a href={PHONE_LINK} className="hover:underline">{PHONE}</a></Reach>
            <Reach icon={Mail}><a href={EMAIL_LINK} className="break-all hover:underline">{EMAIL}</a></Reach>
            <Reach icon={MapPin}>{ADDRESS.join(', ')}</Reach>
            <Reach icon={Clock}>{HOURS.map(line => <span key={line} className="block">{line}</span>)}</Reach>
            <Reach icon={Building2}><Link to="/contact" className="font-medium text-blue-700 hover:underline">See the map</Link></Reach>
          </ul>
        </div>
        <div className={`${CARD} p-5 sm:p-7 lg:col-span-3`}><EnquiryForm courses={courses} /></div>
      </Section>
    </>
  );
};

export default LandingPage;
