// src/pages/Contact/ContactPage.jsx

import React from 'react';
import { useSearchParams } from 'react-router';
import { Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import EnquiryForm from '../../components/Enquiry/EnquiryForm';
import { Heading, Point, Section } from '../../components/Public/PublicKit';
import SEO from '../../components/SEO/SEO';
import { publicAPI } from '../../services/publicAPI';
import { ADDRESS, COLLEGE, EMAIL, EMAIL_LINK, HOURS, MAP_FRAME, MAP_LINK, PHONE, PHONE_LINK, SCHEMA, SITE } from '../../utils/college';
import { CARD } from '../../utils/feesStyles';
import { useSection } from '../../utils/useSection';

const LINK = 'font-medium text-blue-700 hover:underline break-all';

const ContactPage = () => {
  const { data: courses } = useSection(publicAPI.getCourses); // the form also works without them
  const course = useSearchParams()[0].get('course') || '';
  return (
    <Section label="Contact us">
      <SEO
        title="Contact us" url={`${SITE}/contact`} schema={SCHEMA}
        description={`Reach ${COLLEGE} in ${ADDRESS.join(', ')}. Call ${PHONE} or email ${EMAIL}.`}
      />
      <Heading isPage title="Talk to us" note="Ask about a course, apply, or come and see the college." />

      <div className="mt-8 grid lg:grid-cols-5 gap-5 items-start">
        <div className={`${CARD} p-5 sm:p-7 lg:col-span-3`}>
          <h2 className="mb-5 text-xl font-semibold text-gray-900">{course ? `Ask about ${course}` : 'Send us a message'}</h2>
          <EnquiryForm key={course} courses={courses} course={course} />
        </div>
        <div className="lg:col-span-2 grid sm:grid-cols-2 gap-5">
          <Point icon={Phone} title="Call us"><a href={PHONE_LINK} className={LINK}>{PHONE}</a></Point>
          <Point icon={Mail} title="Email us"><a href={EMAIL_LINK} className={LINK}>{EMAIL}</a></Point>
          <Point icon={MapPin} title="Visit us">{ADDRESS.map(line => <span key={line} className="block">{line}</span>)}</Point>
          <Point icon={Clock} title="Office hours">{HOURS.map(line => <span key={line} className="block">{line}</span>)}</Point>
        </div>
      </div>

      <div className={`${CARD} mt-5 overflow-hidden`}>
        <div className="p-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-gray-900">Find us</h2>
          <a href={MAP_LINK} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center ${LINK}`}>Open the map<ExternalLink className="w-4 h-4 ml-1.5" /></a>
        </div>
        <iframe title={`Map showing ${COLLEGE}`} src={MAP_FRAME} loading="lazy" className="block w-full h-96 bg-gray-100" />
      </div>
    </Section>
  );
};

export default ContactPage;
