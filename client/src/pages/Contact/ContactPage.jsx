import React, { useEffect } from 'react';
import { useLocation } from 'react-router';
import { motion } from 'framer-motion';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageSquare,
  ArrowRight,
  Info,
} from 'lucide-react';
import SEO from '../../components/SEO/SEO';
import EnquiryForm from '../../components/Enquiry/EnquiryForm';
import { useEnquiryStore } from '../../stores/enquiryStore';
import toast from 'react-hot-toast';
import {
  fadeInUp,
  staggerContainer,
  staggerContainerSlow,
} from '../../components/Landing/animations';

const CONTACT = {
  phone: '0116882211',
  phoneHref: 'tel:+254116882211',
  email: 'info@serianinstitute.ac.ke',
  emailHref: 'mailto:info@serianinstitute.ac.ke',
  addressLine1: 'Tuala, Ongata Rongai',
  addressLine2: 'Kajiado County, Kenya',
  hoursWeekday: 'Mon – Fri: 8:00 AM – 5:00 PM',
  hoursSaturday: 'Sat: 8:00 AM – 1:00 PM',
};

// =========================================================
// STRUCTURED DATA — EducationalOrganization + LocalBusiness
// =========================================================
const CONTACT_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  '@id': 'https://www.serianinstitute.ac.ke/#organization',
  name: 'Serian Business and Technology College',
  alternateName: 'SBTC',
  url: 'https://www.serianinstitute.ac.ke/',
  logo: 'https://www.serianinstitute.ac.ke/images/logo.png',
  image: 'https://www.serianinstitute.ac.ke/images/logo.png',
  description:
    'Serian Business and Technology College offers industry-aligned programs in nursing, driving, technical skills, hospitality, business, and computing in Tuala, Ongata Rongai, Kajiado County, Kenya.',
  telephone: '+254116882211',
  email: 'info@serianinstitute.ac.ke',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Tuala',
    addressLocality: 'Ongata Rongai',
    addressRegion: 'Kajiado County',
    addressCountry: 'KE',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: -1.4043720140330265,
    longitude: 36.80647329084155,
  },
  areaServed: {
    '@type': 'Country',
    name: 'Kenya',
  },
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
      ],
      opens: '08:00',
      closes: '17:00',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Saturday'],
      opens: '08:00',
      closes: '13:00',
    },
  ],
  sameAs: [
    'https://www.facebook.com/serianinstitute',
    'https://www.instagram.com/serianinstitute',
    'https://www.linkedin.com/company/serianinstitute',
  ],
};

// OpenStreetMap embed centered on the exact campus location.
const MAP_EMBED_URL =
  'https://www.openstreetmap.org/export/embed.html?bbox=36.7965%2C-1.4144%2C36.8165%2C-1.3944&layer=mapnik&marker=-1.4043720140330265%2C36.80647329084155';

const MAP_EXTERNAL_URL =
  'https://www.openstreetmap.org/?mlat=-1.4043720140330265&mlon=36.80647329084155#map=16/-1.4043720140330265/36.80647329084155';

const ContactPage = () => {
  const location = useLocation();
  const { submitEnquiry, loading } = useEnquiryStore();
  const [submitted, setSubmitted] = React.useState(false);
  const [error, setError] = React.useState(null);

  /* =========================================================
     HANDLE PREFILL FROM LANDING MINI FORM
  ========================================================= */
  useEffect(() => {
    const prefill = location.state?.prefill;
    if (prefill) {
      try {
        sessionStorage.setItem(
          'enquiryPrefill',
          JSON.stringify(prefill)
        );
        toast.success(
          'We saved your details — just finish the form below.'
        );
      } catch (err) {
        // sessionStorage may be unavailable (private mode) — fail silently
      }
    }
  }, [location.state]);

  /* =========================================================
     SUBMIT HANDLER
  ========================================================= */
  const handleSubmit = async (formData) => {
    setError(null);
    const result = await submitEnquiry(formData);

    if (result.success) {
      setSubmitted(true);
      sessionStorage.removeItem('enquiryPrefill');
      toast.success(
        result.message || 'Enquiry submitted successfully!'
      );
    } else {
      setError(
        result.message ||
          'Failed to submit enquiry. Please try again.'
      );
      toast.error(result.message || 'Failed to submit enquiry');
    }
  };

  /* =========================================================
     SUCCESS STATE
  ========================================================= */
  if (submitted) {
    return (
      <>
        <SEO
          title="Enquiry Submitted"
          description="Thank you for contacting Serian Business and Technology College. Our admissions team will get back to you shortly."
          url="https://www.serianinstitute.ac.ke/contact"
          schema={CONTACT_SCHEMA}
        />
        <section className="min-h-[60vh] flex items-center justify-center px-4 py-20 bg-gradient-to-br from-gray-50 via-white to-purple-50/30">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="w-full max-w-xl text-center bg-white rounded-2xl shadow-xl border border-purple-100 p-8 sm:p-10"
          >
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <svg
                className="w-8 h-8 text-green-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Enquiry Submitted!
            </h2>
            <p className="text-gray-600 mb-6">
              Thank you for reaching out. Our admissions team will get
              back to you within one business day.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href={CONTACT.phoneHref}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-purple-600 to-blue-700 text-white text-sm font-semibold hover:shadow-lg transition-all"
              >
                <Phone className="w-4 h-4" />
                Call Us Instead
              </a>
              <a
                href={CONTACT.emailHref}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border-2 border-purple-200 text-purple-700 text-sm font-semibold hover:bg-purple-50 transition-all"
              >
                <Mail className="w-4 h-4" />
                Email Us
              </a>
            </div>
          </motion.div>
        </section>
      </>
    );
  }

  /* =========================================================
     PAGE
  ========================================================= */
  return (
    <>
      <SEO
        title="Contact Us"
        description="Get in touch with Serian Business and Technology College in Tuala, Ongata Rongai, Kajiado County. Call 0116882211 or email info@serianinstitute.ac.ke."
        image="https://www.serianinstitute.ac.ke/images/og-contact.jpg"
        url="https://www.serianinstitute.ac.ke/contact"
        schema={CONTACT_SCHEMA}
      />

      <div className="min-h-screen bg-gradient-to-b from-white via-purple-50/20 to-white overflow-x-hidden">

        {/* ============================================================
            HERO HEADER — clean text + CTAs, no background
        ============================================================ */}
        <section
          aria-labelledby="contact-heading"
          className="relative w-full px-4 sm:px-6 lg:px-8 pt-12 sm:pt-14 md:pt-16 pb-10 sm:pb-12 md:pb-14"
        >
          <motion.div
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="relative w-full max-w-4xl mx-auto text-center"
          >
            {/* Overline */}
            <motion.div
              variants={fadeInUp}
              className="flex items-center justify-center gap-3 mb-4"
            >
              <span className="block w-10 h-[2px] bg-gradient-to-r from-purple-500 to-blue-600" />
              <span className="text-xs sm:text-sm font-bold tracking-[0.25em] uppercase text-purple-700">
                Contact Us
              </span>
              <span className="block w-10 h-[2px] bg-gradient-to-r from-blue-600 to-purple-500" />
            </motion.div>

            {/* Heading */}
            <motion.h1
              id="contact-heading"
              variants={fadeInUp}
              className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 leading-tight"
            >
              We'd love to{' '}
              <span className="bg-gradient-to-r from-purple-700 to-blue-800 bg-clip-text text-transparent">
                hear from you
              </span>
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              variants={fadeInUp}
              className="mt-4 text-sm sm:text-base md:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed"
            >
              Whether you're exploring programs, ready to enroll, or just
              have a question — our team is here to help. Reach out by
              phone, email, or through the form below.
            </motion.p>

            {/* CTA buttons */}
            <motion.div
              variants={fadeInUp}
              className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3"
            >
              <a
                href="#enquiry-section"
                className="group inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-blue-700 hover:from-purple-700 hover:to-blue-800 text-white text-sm font-semibold shadow-lg shadow-purple-200/50 hover:shadow-xl hover:shadow-purple-300/50 transition-all duration-200 w-full sm:w-auto"
              >
                <MessageSquare className="w-4 h-4" />
                Send an Admission Enquiry
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </a>
              <a
                href={CONTACT.phoneHref}
                className="group inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-white border-2 border-purple-200 hover:border-purple-300 hover:bg-purple-50 text-purple-800 text-sm font-semibold transition-all duration-200 w-full sm:w-auto"
              >
                <Phone className="w-4 h-4" />
                Call {CONTACT.phone}
              </a>
            </motion.div>
          </motion.div>
        </section>

        {/* ============================================================
            SECTION DIVIDER — separates hero from summary
        ============================================================ */}
        <div
          aria-hidden="true"
          className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10"
        >
          <div className="flex items-center justify-center gap-3">
            <span className="block flex-1 h-px bg-gradient-to-r from-transparent via-purple-200 to-purple-300" />
            <span className="w-2 h-2 rounded-full bg-purple-400" />
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            <span className="w-2 h-2 rounded-full bg-purple-400" />
            <span className="block flex-1 h-px bg-gradient-to-l from-transparent via-purple-200 to-purple-300" />
          </div>
        </div>

        {/* ============================================================
            ANSWER-FIRST SUMMARY — own card, own visual block
        ============================================================ */}
        <section
          aria-label="Contact summary"
          className="relative w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-12 md:pt-14 pb-2"
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="relative bg-gradient-to-br from-purple-50/70 via-white to-blue-50/50 rounded-2xl border border-purple-100 shadow-sm p-6 sm:p-7 md:p-8"
          >
            {/* Small icon chip */}
            <div className="flex justify-center mb-4">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-purple-200 shadow-sm">
                <Info className="w-3.5 h-3.5 text-purple-600" />
                <span className="text-[10px] sm:text-[11px] font-bold tracking-wider uppercase text-purple-700">
                  At a glance
                </span>
              </span>
            </div>

            <p className="text-center text-sm sm:text-base text-gray-700 leading-relaxed">
              <strong className="text-gray-900">
                Serian Business and Technology College
              </strong>{' '}
              is located in Tuala, Ongata Rongai, Kajiado County, Kenya.
              You can reach the admissions team by calling{' '}
              <a
                href={CONTACT.phoneHref}
                className="font-semibold text-purple-700 hover:underline"
              >
                0116882211
              </a>{' '}
              or emailing{' '}
              <a
                href={CONTACT.emailHref}
                className="font-semibold text-purple-700 hover:underline break-all"
              >
                info@serianinstitute.ac.ke
              </a>
              . Office hours are Monday–Friday 8:00 AM–5:00 PM and
              Saturday 8:00 AM–1:00 PM.
            </p>
          </motion.div>
        </section>

        {/* ============================================================
            CONTACT INFO CARDS
        ============================================================ */}
        <section
          aria-label="Contact information"
          className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-12 md:pt-14 pb-10 sm:pb-12 md:pb-14"
        >
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            variants={staggerContainerSlow}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {/* Phone Card */}
            <motion.a
              variants={fadeInUp}
              href={CONTACT.phoneHref}
              className="group bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 hover:shadow-xl hover:shadow-purple-200/40 hover:-translate-y-1 transition-all duration-300"
            >
              <div className="w-11 h-11 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-4 group-hover:bg-purple-600 group-hover:text-white transition-colors duration-300">
                <Phone className="w-5 h-5" />
              </div>
              <h3 className="text-[11px] font-bold tracking-wider uppercase text-gray-400 mb-1">
                Call Us
              </h3>
              <p className="text-sm sm:text-base font-semibold text-gray-800 group-hover:text-purple-700 transition-colors whitespace-nowrap">
                {CONTACT.phone}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Mon – Sat during office hours
              </p>
            </motion.a>

            {/* Email Card */}
            <motion.a
              variants={fadeInUp}
              href={CONTACT.emailHref}
              className="group bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 hover:shadow-xl hover:shadow-purple-200/40 hover:-translate-y-1 transition-all duration-300"
            >
              <div className="w-11 h-11 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-4 group-hover:bg-purple-600 group-hover:text-white transition-colors duration-300">
                <Mail className="w-5 h-5" />
              </div>
              <h3 className="text-[11px] font-bold tracking-wider uppercase text-gray-400 mb-1">
                Email Us
              </h3>
              <p className="text-sm sm:text-base font-semibold text-gray-800 group-hover:text-purple-700 transition-colors break-all">
                {CONTACT.email}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                We reply within 1 business day
              </p>
            </motion.a>

            {/* Location Card */}
            <motion.div
              variants={fadeInUp}
              className="group bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 hover:shadow-xl hover:shadow-purple-200/40 hover:-translate-y-1 transition-all duration-300"
            >
              <div className="w-11 h-11 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-4">
                <MapPin className="w-5 h-5" />
              </div>
              <h3 className="text-[11px] font-bold tracking-wider uppercase text-gray-400 mb-1">
                Visit Us
              </h3>
              <p className="text-sm sm:text-base font-semibold text-gray-800 leading-snug">
                {CONTACT.addressLine1}
              </p>
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                {CONTACT.addressLine2}
              </p>
            </motion.div>

            {/* Hours Card */}
            <motion.div
              variants={fadeInUp}
              className="group bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 hover:shadow-xl hover:shadow-purple-200/40 hover:-translate-y-1 transition-all duration-300"
            >
              <div className="w-11 h-11 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-4">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-[11px] font-bold tracking-wider uppercase text-gray-400 mb-1">
                Office Hours
              </h3>
              <p className="text-sm sm:text-base font-semibold text-gray-800 whitespace-nowrap">
                {CONTACT.hoursWeekday}
              </p>
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5 whitespace-nowrap">
                {CONTACT.hoursSaturday}
              </p>
            </motion.div>
          </motion.div>
        </section>

        {/* ============================================================
            MAP SECTION
        ============================================================ */}
        <section
          aria-labelledby="map-heading"
          className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pb-12 sm:pb-14 md:pb-16"
        >
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            variants={fadeInUp}
            className="bg-white rounded-2xl border border-purple-100 shadow-lg shadow-purple-200/20 overflow-hidden"
          >
            {/* Map header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 sm:px-6 py-4 border-b border-purple-100">
              <div>
                <h2
                  id="map-heading"
                  className="text-base sm:text-lg font-bold text-gray-900"
                >
                  Find Our Campus
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                  {CONTACT.addressLine1} · {CONTACT.addressLine2}
                </p>
              </div>
              <a
                href={MAP_EXTERNAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-purple-700 hover:text-purple-800 self-start sm:self-auto"
              >
                Open in Maps
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </a>
            </div>

            {/* Map iframe */}
            <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] md:aspect-[21/9] bg-gray-100">
              <iframe
                title="Map showing Serian Business and Technology College location in Tuala, Ongata Rongai"
                src={MAP_EMBED_URL}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="absolute inset-0 w-full h-full border-0"
                allowFullScreen
              />
            </div>
          </motion.div>
        </section>

        {/* ============================================================
            FULL ENQUIRY FORM
        ============================================================ */}
        <section
          id="enquiry-section"
          aria-labelledby="contact-form-heading"
          className="relative w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 pb-16 sm:pb-20 md:pb-24"
        >
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            variants={fadeInUp}
            className="bg-white rounded-2xl border border-purple-100 shadow-xl shadow-purple-200/20 p-6 sm:p-8 md:p-10"
          >
            {/* Form header */}
            <div className="text-center mb-8">
              <div className="flex items-center justify-center gap-3 mb-3">
                <span className="block w-8 h-[2px] bg-gradient-to-r from-purple-500 to-blue-600" />
                <MessageSquare className="w-4 h-4 text-purple-600" />
                <span className="block w-8 h-[2px] bg-gradient-to-r from-blue-600 to-purple-500" />
              </div>
              <h2
                id="contact-form-heading"
                className="text-2xl sm:text-3xl font-bold text-gray-900"
              >
                Send us a message
              </h2>
              <p className="mt-2 text-sm sm:text-base text-gray-600 max-w-xl mx-auto">
                Fill in as much detail as you can — it helps us route your
                enquiry to the right team and reply faster.
              </p>
            </div>

            {/* Error banner */}
            {error && (
              <div className="mb-5 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start">
                <svg
                  className="w-4 h-4 text-red-500 mr-2 flex-shrink-0 mt-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {/* Full enquiry form — prefill from landing mini form */}
            <EnquiryForm
              onSubmit={handleSubmit}
              loading={loading}
              showTitle={false}
              compact={false}
              prefill={location.state?.prefill || null}
            />
          </motion.div>
        </section>

      </div>
    </>
  );
};

export default ContactPage;