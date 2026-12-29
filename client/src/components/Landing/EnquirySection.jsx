// src/components/Landing/EnquirySection.jsx
// Split-layout "Get in Touch" section.
// Left: heading, description, quick contact info.
// Right: compact MiniEnquiryForm that redirects to /contact on submit.

import React from 'react';
import { motion } from 'framer-motion';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageCircle,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router';
import MiniEnquiryForm from '../Enquiry/MiniEnquiryForm';
import { fadeInLeft, fadeInRight, staggerContainer } from './animations';

const CONTACT = {
  phone: '0116882211',
  phoneHref: 'tel:+254116882211',
  email: 'info@serianinstitute.ac.ke',
  emailHref: 'mailto:info@serianinstitute.ac.ke',
  address: 'Tuala, Ongata Rongai, Kajiado County, Kenya',
  hoursWeekday: 'Mon – Fri · 8:00 AM – 5:00 PM',
  hoursSaturday: 'Sat · 8:00 AM – 1:00 PM',
};

const EnquirySection = () => {
  return (
    <section
      id="enquiry-section"
      aria-labelledby="enquiry-heading"
      className="
        relative
        w-full
        pt-0
        pb-16
        sm:pb-20
        md:pb-24
        lg:pb-28
        bg-gradient-to-b from-white via-purple-50/20 to-white
        overflow-hidden
      "
    >
      {/* Decorative background blur */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-purple-200/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-blue-200/20 blur-3xl" />

      <div className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 lg:gap-16 items-start">

          {/* ============================================================
              LEFT — Content + Contact Info
          ============================================================ */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            variants={staggerContainer}
            className="md:col-span-5 space-y-6"
          >
            {/* Overline */}
            <motion.div
              variants={fadeInLeft}
              className="flex items-center gap-3"
            >
              <span className="block w-10 h-[2px] bg-gradient-to-r from-purple-500 to-blue-600" />
              <span className="text-xs sm:text-sm font-bold tracking-[0.2em] uppercase text-purple-700">
                Get In Touch
              </span>
            </motion.div>

            {/* Heading */}
            <motion.h2
              id="enquiry-heading"
              variants={fadeInLeft}
              className="text-3xl sm:text-4xl md:text-4xl lg:text-5xl font-bold leading-[1.1] text-gray-900"
            >
              Let's talk about{' '}
              <span className="bg-gradient-to-r from-purple-700 to-blue-800 bg-clip-text text-transparent">
                your future
              </span>
            </motion.h2>

            {/* Short accent */}
            <motion.div
              variants={fadeInLeft}
              className="w-20 h-1 rounded-full bg-gradient-to-r from-purple-500 to-blue-600"
            />

            {/* Description */}
            <motion.p
              variants={fadeInLeft}
              className="text-sm sm:text-base text-gray-600 leading-relaxed max-w-md"
            >
              Have a question about our programs, admissions, or fees?
              Fill in the short form and our admissions team will get back
              to you — usually within one business day.
            </motion.p>

            {/* Contact block — semantic <address> */}
            <motion.address
              variants={fadeInLeft}
              className="not-italic space-y-3.5 pt-2"
            >
              {/* Phone */}
              <a
                href={CONTACT.phoneHref}
                className="flex items-start gap-3 group"
                aria-label={`Call us at ${CONTACT.phone}`}
              >
                <span className="w-10 h-10 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center flex-shrink-0 group-hover:bg-purple-600 group-hover:text-white transition-colors duration-200">
                  <Phone className="w-4 h-4" />
                </span>
                <span className="min-w-0 pt-0.5">
                  <span className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    Call Us
                  </span>
                  <span className="block text-sm sm:text-base font-semibold text-gray-800 group-hover:text-purple-700 transition-colors">
                    {CONTACT.phone}
                  </span>
                </span>
              </a>

              {/* Email */}
              <a
                href={CONTACT.emailHref}
                className="flex items-start gap-3 group"
                aria-label={`Email us at ${CONTACT.email}`}
              >
                <span className="w-10 h-10 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center flex-shrink-0 group-hover:bg-purple-600 group-hover:text-white transition-colors duration-200">
                  <Mail className="w-4 h-4" />
                </span>
                <span className="min-w-0 pt-0.5">
                  <span className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    Email Us
                  </span>
                  <span className="block text-sm sm:text-base font-semibold text-gray-800 group-hover:text-purple-700 transition-colors break-all sm:break-normal">
                    {CONTACT.email}
                  </span>
                </span>
              </a>

              {/* Location */}
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-4 h-4" />
                </span>
                <span className="min-w-0 pt-0.5">
                  <span className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    Visit Us
                  </span>
                  <span className="block text-sm sm:text-base font-semibold text-gray-800">
                    {CONTACT.address}
                  </span>
                </span>
              </div>

              {/* Office Hours */}
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-4 h-4" />
                </span>
                <span className="min-w-0 pt-0.5">
                  <span className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    Office Hours
                  </span>
                  <span className="block text-sm sm:text-base font-semibold text-gray-800">
                    {CONTACT.hoursWeekday}
                  </span>
                  <span className="block text-xs sm:text-sm text-gray-500 mt-0.5">
                    {CONTACT.hoursSaturday}
                  </span>
                </span>
              </div>
            </motion.address>

            {/* CTA — link to full contact page */}
            <motion.div variants={fadeInLeft} className="pt-1">
              <Link
                to="/contact"
                className="
                  group
                  inline-flex
                  items-center
                  gap-2
                  text-sm
                  font-semibold
                  text-purple-700
                  hover:text-purple-800
                "
              >
                <MessageCircle className="w-4 h-4" />
                <span>Visit full contact page</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </motion.div>
          </motion.div>

          {/* ============================================================
              RIGHT — Compact Enquiry Form
          ============================================================ */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            variants={fadeInRight}
            className="
              md:col-span-7
              w-full
              bg-white
              rounded-2xl
              shadow-xl
              shadow-purple-200/30
              border
              border-purple-100
              p-6
              sm:p-7
              md:p-8
            "
          >
            {/* Small form header */}
            <div className="mb-5">
              <h3 className="text-lg sm:text-xl font-bold text-gray-900">
                Send us a quick message
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Just a few details and we'll take it from there.
              </p>
            </div>

            <MiniEnquiryForm />
          </motion.div>

        </div>
      </div>
    </section>
  );
};

export default EnquirySection;