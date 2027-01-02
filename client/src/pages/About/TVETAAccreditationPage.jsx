// src/pages/About/TVETAAccreditationPage.jsx

import React from 'react';
import { BadgeCheck, Building2, CheckCircle2, ClipboardList, FileCheck2, GraduationCap, Phone, ShieldCheck, Users } from 'lucide-react';
import { ButtonLink, Heading, Point, Section } from '../../components/Public/PublicKit';
import SEO from '../../components/SEO/SEO';
import { COLLEGE, SCHEMA, SITE } from '../../utils/college';
import { CARD } from '../../utils/feesStyles';

const ACCREDITED = {
  ...SCHEMA,
  hasCredential: [{
    '@type': 'EducationalOccupationalCredential',
    name: 'TVETA Registration',
    credentialCategory: 'Technical and Vocational Education and Training',
    recognizedBy: { '@type': 'Organization', name: 'Technical and Vocational Education and Training Authority (TVETA)', url: 'https://www.tveta.go.ke/' }
  }]
};

const PRACTICES = [
  [ClipboardList, 'Documented schemes of work and lesson delivery records for every unit.'],
  [CheckCircle2, 'Continuous assessment, practical assessment and end-of-term examinations.'],
  [ShieldCheck, 'Workshop and laboratory safety inspections with maintained equipment registers.'],
  [Users, 'Learner feedback reviewed each term by the academic board.'],
  [Building2, 'Industry attachment supervision and employer reporting.']
];

const TVETAAccreditationPage = () => (
  <>
    <SEO
      title="TVETA accreditation" url={`${SITE}/about/tveta-accreditation`} schema={ACCREDITED}
      description="SBTC is a TVETA-registered technical and vocational college in Tuala, Ongata Rongai. See our approved curricula, qualified trainers and how we keep our standards."
    />
    <Section label="Accreditation">
      <Heading
        isPage title="TVETA accreditation and quality"
        note={`${COLLEGE} is registered with the Technical and Vocational Education and Training Authority (TVETA) as a technical and vocational college.`}
      />
      <div className="mt-8 grid md:grid-cols-3 gap-4">
        <Point icon={BadgeCheck} title="Registered college">Registered with TVETA to offer technical and vocational training.</Point>
        <Point icon={FileCheck2} title="Approved curricula">Programmes follow approved TVET CDACC and examining-body curricula, assessed to national standards.</Point>
        <Point icon={GraduationCap} title="Qualified trainers">Trainers hold the required technical and teaching qualifications, and keep developing them.</Point>
      </div>
    </Section>

    <Section label="What it means for you" isTinted>
      <Heading
        title="What it means for you"
        note="Studying at a registered college means your programme, trainers and assessment are subject to national oversight. Certificates earned through recognised examining bodies are accepted by employers and by institutions offering further study."
      />
    </Section>

    <Section label="How we keep our standards">
      <Heading title="How we keep our standards" />
      <ul className={`${CARD} mt-8 divide-y divide-gray-100`}>
        {PRACTICES.map(([icon, text]) => {
          const Icon = icon;
          return <li key={text} className="px-5 py-4 flex items-start gap-4 text-base text-gray-700"><Icon className="w-5 h-5 mt-0.5 flex-shrink-0 text-blue-700" />{text}</li>;
        })}
      </ul>
      <div className={`${CARD} mt-5 p-6 flex flex-col md:flex-row md:items-center justify-between gap-5`}>
        <div className="max-w-2xl">
          <h2 className="text-xl font-semibold text-gray-900">See the documents</h2>
          <p className="mt-1.5 text-base text-gray-600">Registration and licence documents can be inspected at the admissions office. Ask us for verified copies.</p>
        </div>
        <ButtonLink to="/contact" icon={Phone}>Ask for copies</ButtonLink>
      </div>
    </Section>
  </>
);

export default TVETAAccreditationPage;
