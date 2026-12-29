// src/pages/About/TVETAAccreditationPage.jsx
// TVETA accreditation & quality assurance page.
// Content: registration status, approved curricula, qualified trainers,
// what accreditation means, quality assurance practices, and documentation.

import React from 'react';
import { Link, useNavigate } from 'react-router';
import { motion } from 'framer-motion';
import {
  BadgeCheck,
  FileCheck2,
  GraduationCap,
  CheckCircle2,
  ShieldCheck,
  Building2,
  ClipboardList,
  Users,
  BookOpen,
  FileText,
  Award,
  ArrowRight,
  Phone,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import SEO from '../../components/SEO/SEO';
import {
  fadeInUp,
  fadeInLeft,
  fadeInRight,
  staggerContainer,
  staggerContainerSlow,
} from '../../components/Landing/animations';

// =========================================================
// SEO — Structured data for the accreditation page
// =========================================================
const ACCREDITATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  '@id': 'https://www.serianinstitute.ac.ke/#organization',
  name: 'Serian Business and Technology College',
  alternateName: 'SBTC',
  url: 'https://www.serianinstitute.ac.ke/',
  logo: 'https://www.serianinstitute.ac.ke/images/logo.png',
  telephone: '+254116882211',
  email: 'info@serianinstitute.ac.ke',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Tuala',
    addressLocality: 'Ongata Rongai',
    addressRegion: 'Kajiado County',
    addressCountry: 'KE',
  },
  hasCredential: [
    {
      '@type': 'EducationalOccupationalCredential',
      name: 'TVETA Registration',
      credentialCategory: 'Technical and Vocational Education and Training',
      recognizedBy: {
        '@type': 'Organization',
        name: 'Technical and Vocational Education and Training Authority (TVETA)',
        url: 'https://www.tveta.go.ke/',
      },
    },
  ],
  description:
    'Serian Business and Technology College (SBTC) is a TVETA-registered technical and vocational education and training institution in Tuala, Ongata Rongai, Kajiado County, Kenya.',
};

// =========================================================
// PAGE
// =========================================================
const TVETAAccreditationPage = () => {
  const navigate = useNavigate();

  /* =========================================================
     DATA — 3 top feature cards
  ========================================================= */
  const features = [
    {
      icon: BadgeCheck,
      title: 'Registered institution',
      description:
        'SBTC is registered with the Technical and Vocational Education and Training Authority (TVETA) as a technical and vocational college.',
    },
    {
      icon: FileCheck2,
      title: 'Approved curricula',
      description:
        'Programmes follow approved TVET CDACC and examining-body curricula, with assessment aligned to national standards.',
    },
    {
      icon: GraduationCap,
      title: 'Qualified trainers',
      description:
        'Trainers hold the required technical and pedagogical qualifications, with continuous professional development.',
    },
  ];

  /* =========================================================
     DATA — Quality assurance in practice
  ========================================================= */
  const qualityAssurance = [
    {
      icon: ClipboardList,
      text: 'Documented schemes of work and lesson delivery records for every unit.',
    },
    {
      icon: CheckCircle2,
      text: 'Continuous assessment, practical assessment and end-of-term examinations.',
    },
    {
      icon: ShieldCheck,
      text: 'Workshop and laboratory safety inspections with maintained equipment registers.',
    },
    {
      icon: Users,
      text: 'Learner feedback reviewed each term by the academic board.',
    },
    {
      icon: Building2,
      text: 'Industry attachment supervision and employer reporting.',
    },
  ];

  return (
    <>
      <SEO
        title="TVETA Accreditation & Quality Assurance"
        description="SBTC is a TVETA-registered technical and vocational college in Tuala, Ongata Rongai. Explore our approved curricula, qualified trainers, and quality assurance practices."
        image="https://www.serianinstitute.ac.ke/images/og-accreditation.jpg"
        url="https://www.serianinstitute.ac.ke/about/tveta-accreditation"
        schema={ACCREDITATION_SCHEMA}
      />

      <div className="min-h-screen bg-white overflow-x-hidden">

        {/* ============================================================
            HERO — dark navy, formal tone
        ============================================================ */}
        <section
          aria-labelledby="accreditation-heading"
          className="relative w-full bg-slate-900 text-white overflow-hidden"
        >
          {/* Decorative gradient accents */}
          <div className="pointer-events-none absolute -top-32 -right-32 w-96 h-96 rounded-full bg-purple-600/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-blue-600/20 blur-3xl" />

          {/* Subtle dot grid */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '32px 32px',
            }}
          />

          <motion.div
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-16 sm:py-20 md:py-24 lg:py-28"
          >
            {/* Overline */}
            <motion.div
              variants={fadeInUp}
              className="flex items-center gap-3 mb-5"
            >
              <span className="block w-10 h-[2px] bg-gradient-to-r from-purple-400 to-blue-400" />
              <span className="text-xs sm:text-sm font-bold tracking-[0.25em] uppercase text-purple-300">
                About Us
              </span>
            </motion.div>

            {/* Heading */}
            <motion.h1
              id="accreditation-heading"
              variants={fadeInUp}
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.1] text-white max-w-3xl"
            >
              TVETA accreditation &{' '}
              <span className="bg-gradient-to-r from-purple-300 via-blue-200 to-purple-300 bg-clip-text text-transparent">
                quality assurance
              </span>
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              variants={fadeInUp}
              className="mt-5 text-sm sm:text-base md:text-lg text-slate-300 leading-relaxed max-w-2xl"
            >
              SBTC operates as a registered technical and vocational
              education and training institution, delivering approved
              curricula and national assessments.
            </motion.p>

            {/* Trust chip */}
            <motion.div
              variants={fadeInUp}
              className="mt-7 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 backdrop-blur-sm border border-white/15"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-xs sm:text-sm font-semibold text-white/90">
                TVETA-Registered · Nationally Recognised
              </span>
            </motion.div>
          </motion.div>
        </section>

        {/* ============================================================
            ANSWER-FIRST SUMMARY — for SEO + AI citation
        ============================================================ */}
        <section
          aria-label="Accreditation summary"
          className="relative w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 pt-12 sm:pt-14 md:pt-16"
        >
          <p className="text-center text-sm sm:text-base text-slate-700 leading-relaxed">
            <strong className="text-slate-900">
              Serian Business and Technology College
            </strong>{' '}
            is registered with the{' '}
            <strong className="text-slate-900">
              Technical and Vocational Education and Training Authority
              (TVETA)
            </strong>{' '}
            as a technical and vocational college. Our programmes follow
            approved TVET CDACC and examining-body curricula, and our
            trainers hold the required technical and pedagogical
            qualifications.
          </p>
        </section>

        {/* ============================================================
            3 FEATURE CARDS
        ============================================================ */}
        <section
          aria-label="Accreditation highlights"
          className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-14 md:py-16"
        >
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            variants={staggerContainerSlow}
            className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6"
          >
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  variants={fadeInUp}
                  whileHover={{ y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="
                    group
                    relative
                    bg-white
                    rounded-2xl
                    border
                    border-slate-200
                    p-6
                    sm:p-7
                    hover:border-purple-200
                    hover:shadow-2xl
                    hover:shadow-purple-200/30
                    transition-all
                    duration-300
                  "
                >
                  {/* Icon chip */}
                  <div
                    className="
                      w-12
                      h-12
                      rounded-xl
                      bg-purple-50
                      text-purple-700
                      flex
                      items-center
                      justify-center
                      mb-5
                      transition-all
                      duration-300
                      group-hover:bg-gradient-to-br
                      group-hover:from-purple-600
                      group-hover:to-blue-700
                      group-hover:text-white
                      group-hover:shadow-lg
                      group-hover:shadow-purple-300/50
                    "
                  >
                    <Icon className="w-6 h-6" />
                  </div>

                  {/* Title */}
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug mb-2">
                    {feature.title}
                  </h2>

                  {/* Description */}
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {feature.description}
                  </p>

                  {/* Hover accent bar */}
                  <div
                    className="
                      absolute
                      bottom-0
                      left-6
                      right-6
                      h-[2px]
                      rounded-full
                      bg-gradient-to-r
                      from-purple-500
                      to-blue-600
                      scale-x-0
                      group-hover:scale-x-100
                      origin-left
                      transition-transform
                      duration-300
                    "
                  />
                </motion.div>
              );
            })}
          </motion.div>
        </section>

        {/* ============================================================
            WHAT ACCREDITATION MEANS FOR YOU
        ============================================================ */}
        <section
          aria-labelledby="what-means-heading"
          className="relative w-full bg-gradient-to-b from-white via-purple-50/30 to-white py-16 sm:py-20 md:py-24"
        >
          <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 lg:gap-16 items-start">

              {/* Left — icon + accent */}
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-80px' }}
                variants={fadeInLeft}
                className="md:col-span-5 space-y-5"
              >
                {/* Overline */}
                <div className="flex items-center gap-3">
                  <span className="block w-10 h-[2px] bg-gradient-to-r from-purple-500 to-blue-600" />
                  <span className="text-xs sm:text-sm font-bold tracking-[0.2em] uppercase text-purple-700">
                    Why It Matters
                  </span>
                </div>

                {/* Heading */}
                <h2
                  id="what-means-heading"
                  className="text-2xl sm:text-3xl md:text-4xl font-bold leading-tight text-slate-900"
                >
                  What accreditation{' '}
                  <span className="bg-gradient-to-r from-purple-700 to-blue-800 bg-clip-text text-transparent">
                    means for you
                  </span>
                </h2>

                {/* Accent */}
                <div className="w-20 h-1 rounded-full bg-gradient-to-r from-purple-500 to-blue-600" />

                {/* Small visual badge */}
                <div className="pt-2">
                  <div className="inline-flex items-center gap-3 px-4 py-3 rounded-xl bg-white border border-purple-100 shadow-sm">
                    <Award className="w-5 h-5 text-purple-600" />
                    <div className="text-left">
                      <p className="text-xs font-bold text-slate-900 leading-tight">
                        Nationally recognised
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Certificates accepted by employers & institutions
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Right — main paragraph */}
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-80px' }}
                variants={fadeInRight}
                className="md:col-span-7"
              >
                <p className="text-base sm:text-lg text-slate-700 leading-relaxed">
                  Studying at a registered institution means your
                  programme, trainers and assessment arrangements are
                  subject to{' '}
                  <strong className="text-slate-900 font-semibold">
                    national oversight
                  </strong>
                  . Certificates earned through recognised examining
                  bodies are accepted by{' '}
                  <strong className="text-slate-900 font-semibold">
                    employers
                  </strong>{' '}
                  and by institutions offering{' '}
                  <strong className="text-slate-900 font-semibold">
                    further study
                  </strong>
                  .
                </p>
              </motion.div>

            </div>
          </div>
        </section>

        {/* ============================================================
            QUALITY ASSURANCE IN PRACTICE
        ============================================================ */}
        <section
          aria-labelledby="quality-assurance-heading"
          className="relative w-full py-16 sm:py-20 md:py-24 bg-white"
        >
          <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10">

            {/* Header */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-80px' }}
              variants={staggerContainerSlow}
              className="text-center max-w-2xl mx-auto mb-12 md:mb-14"
            >
              <motion.div
                variants={fadeInUp}
                className="flex items-center justify-center gap-3 mb-4"
              >
                <span className="block w-10 h-[2px] bg-gradient-to-r from-purple-500 to-blue-600" />
                <span className="text-xs sm:text-sm font-bold tracking-[0.2em] uppercase text-purple-700">
                  Our Standards
                </span>
                <span className="block w-10 h-[2px] bg-gradient-to-r from-blue-600 to-purple-500" />
              </motion.div>

              <motion.h2
                id="quality-assurance-heading"
                variants={fadeInUp}
                className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 leading-tight"
              >
                Quality assurance{' '}
                <span className="bg-gradient-to-r from-purple-700 to-blue-800 bg-clip-text text-transparent">
                  in practice
                </span>
              </motion.h2>

              <motion.p
                variants={fadeInUp}
                className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed"
              >
                Five concrete practices that keep our teaching,
                assessment, and learner experience aligned with national
                TVET standards.
              </motion.p>
            </motion.div>

            {/* Quality assurance list */}
            <motion.ul
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-80px' }}
              variants={staggerContainerSlow}
              className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5 max-w-5xl mx-auto"
            >
              {qualityAssurance.map((item, index) => {
                const Icon = item.icon;
                const number = String(index + 1).padStart(2, '0');

                return (
                  <motion.li
                    key={index}
                    variants={fadeInUp}
                    whileHover={{ x: 4 }}
                    transition={{ duration: 0.2 }}
                    className="
                      group
                      relative
                      flex
                      items-start
                      gap-4
                      bg-white
                      rounded-xl
                      border
                      border-slate-200
                      p-4
                      sm:p-5
                      hover:border-purple-200
                      hover:shadow-lg
                      hover:shadow-purple-200/30
                      transition-all
                      duration-300
                    "
                  >
                    {/* Icon chip */}
                    <div
                      className="
                        flex-shrink-0
                        w-10
                        h-10
                        rounded-lg
                        bg-purple-50
                        text-purple-700
                        flex
                        items-center
                        justify-center
                        transition-all
                        duration-300
                        group-hover:bg-gradient-to-br
                        group-hover:from-purple-600
                        group-hover:to-blue-700
                        group-hover:text-white
                        group-hover:shadow-md
                        group-hover:shadow-purple-300/50
                      "
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    {/* Text */}
                    <div className="min-w-0 flex-1 pt-1">
                      <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                        {item.text}
                      </p>
                    </div>

                    {/* Number */}
                    <span
                      className="
                        flex-shrink-0
                        text-xs
                        font-bold
                        tracking-wider
                        text-slate-300
                        group-hover:text-purple-500
                        transition-colors
                        duration-300
                        pt-1
                      "
                    >
                      {number}
                    </span>
                  </motion.li>
                );
              })}
            </motion.ul>

          </div>
        </section>

        {/* ============================================================
            DOCUMENTATION INFO BOX + CTAs
        ============================================================ */}
        <section
          aria-labelledby="documentation-heading"
          className="relative w-full pb-16 sm:pb-20 md:pb-24 bg-white"
        >
          <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-10">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-80px' }}
              variants={fadeInUp}
              className="
                relative
                bg-gradient-to-br
                from-slate-50
                via-white
                to-purple-50/40
                rounded-2xl
                border
                border-slate-200
                p-6
                sm:p-8
                md:p-10
              "
            >
              {/* Icon chip */}
              <div className="flex justify-center mb-5">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-purple-200 shadow-sm">
                  <FileText className="w-3.5 h-3.5 text-purple-600" />
                  <span className="text-[10px] sm:text-[11px] font-bold tracking-wider uppercase text-purple-700">
                    Documentation
                  </span>
                </span>
              </div>

              {/* Text */}
              <p className="text-center text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl mx-auto">
                Registration and licence documentation is available for
                inspection at the admissions office. Contact us if you
                would like verified copies of specific certificates or
                programme approvals.
              </p>

              {/* CTAs */}
              <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  to="/admissions"
                  className="
                    group
                    inline-flex
                    items-center
                    justify-center
                    gap-2
                    px-6
                    py-3
                    rounded-xl
                    bg-gradient-to-r
                    from-purple-600
                    to-blue-700
                    hover:from-purple-700
                    hover:to-blue-800
                    text-white
                    text-sm
                    font-semibold
                    shadow-md
                    shadow-purple-200/50
                    hover:shadow-lg
                    hover:shadow-purple-300/50
                    transition-all
                    duration-200
                    w-full
                    sm:w-auto
                  "
                >
                  <GraduationCap className="w-4 h-4" />
                  Apply Now
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </Link>

                <Link
                  to="/contact"
                  className="
                    group
                    inline-flex
                    items-center
                    justify-center
                    gap-2
                    px-6
                    py-3
                    rounded-xl
                    bg-white
                    border-2
                    border-purple-200
                    hover:border-purple-300
                    hover:bg-purple-50
                    text-purple-800
                    text-sm
                    font-semibold
                    transition-all
                    duration-200
                    w-full
                    sm:w-auto
                  "
                >
                  <Phone className="w-4 h-4" />
                  Request Documentation
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

      </div>
    </>
  );
};

export default TVETAAccreditationPage;