import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router';
import {
  ArrowRight,
  Phone,
  Sparkles,
  GraduationCap,
  BadgeCheck,
  Award,
} from 'lucide-react';
import { fadeInUp, staggerContainer } from './animations';

const CTASection = ({ onEnquire }) => {
  return (
    <section
      aria-labelledby="cta-heading"
      className="relative w-full overflow-hidden bg-gradient-to-br from-purple-800 via-purple-700 to-blue-900"
    >
      {/* ============================================================
          DECORATIVE BACKGROUND
      ============================================================ */}

      {/* Blurred orbs */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-[28rem] h-[28rem] rounded-full bg-purple-500/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 w-[28rem] h-[28rem] rounded-full bg-blue-500/25 blur-3xl" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[36rem] h-[36rem] rounded-full bg-purple-400/10 blur-3xl" />

      {/* Subtle dot grid pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '32px 32px',
        }}
      />

      {/* Floating sparkles (decorative) */}
      <div className="pointer-events-none absolute top-16 left-[10%] hidden md:block">
        <Sparkles className="w-5 h-5 text-purple-200/40" />
      </div>
      <div className="pointer-events-none absolute bottom-20 right-[12%] hidden md:block">
        <Sparkles className="w-4 h-4 text-blue-200/40" />
      </div>
      <div className="pointer-events-none absolute top-24 right-[18%] hidden lg:block">
        <Sparkles className="w-3 h-3 text-white/30" />
      </div>

      {/* ============================================================
          CURVED TOP SEPARATOR
      ============================================================ */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-8 sm:h-12"
      >
        <svg
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
          className="w-full h-full"
          fill="none"
        >
          <path
            d="M0,0 C360,60 1080,60 1440,0 L1440,0 L0,0 Z"
            fill="white"
            opacity="0.06"
          />
        </svg>
      </div>

      {/* ============================================================
          CONTENT
      ============================================================ */}
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-80px' }}
        variants={staggerContainer}
        className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 md:py-28 lg:py-32 text-center"
      >
        {/* Overline chip */}
        <motion.div
          variants={fadeInUp}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 mb-6"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span className="text-[11px] sm:text-xs font-bold tracking-[0.15em] uppercase text-white/95">
            Ready to Enroll?
          </span>
        </motion.div>

        {/* Heading */}
        <motion.h2
          id="cta-heading"
          variants={fadeInUp}
          className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.1] text-white tracking-tight"
        >
          Your Future Starts With{' '}
          <span className="bg-gradient-to-r from-purple-200 via-blue-100 to-purple-200 bg-clip-text text-transparent">
            One Decision
          </span>
        </motion.h2>

        {/* Subtitle */}
        <motion.p
          variants={fadeInUp}
          className="mt-5 text-sm sm:text-base md:text-lg text-white/85 max-w-2xl mx-auto leading-relaxed"
        >
          Join over <strong className="font-semibold text-white">500 graduates</strong>{' '}
          who turned skills into careers. Applications for the{' '}
          <strong className="font-semibold text-white">2026 intake</strong> are
          now open — talk to our admissions team today.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          variants={fadeInUp}
          className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4"
        >
          {/* Primary — white solid, pops on dark bg */}
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985 }}
            type="button"
            onClick={onEnquire}
            className="
              group
              inline-flex
              items-center
              justify-center
              gap-2
              px-7
              py-3.5
              rounded-xl
              bg-white
              text-purple-800
              text-sm
              sm:text-base
              font-semibold
              shadow-lg
              shadow-black/10
              hover:bg-purple-50
              hover:shadow-xl
              transition-all
              duration-200
              w-full
              sm:w-auto
            "
          >
            <GraduationCap className="w-5 h-5" />
            Start Your Application
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </motion.button>

          {/* Secondary — glass, softer */}
          <motion.a
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985 }}
            href="tel:+254116882211"
            className="
              group
              inline-flex
              items-center
              justify-center
              gap-2
              px-7
              py-3.5
              rounded-xl
              bg-white/10
              hover:bg-white/20
              backdrop-blur-sm
              border
              border-white/30
              hover:border-white/50
              text-white
              text-sm
              sm:text-base
              font-semibold
              transition-all
              duration-200
              w-full
              sm:w-auto
            "
          >
            <Phone className="w-4 h-4" />
            Speak to Admissions
          </motion.a>
        </motion.div>

        {/* Trust line */}
        <motion.div
          variants={fadeInUp}
          className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] sm:text-xs text-white/70"
        >
          <span className="inline-flex items-center gap-1.5">
            <BadgeCheck className="w-3.5 h-3.5 text-emerald-300" />
            TVETA Registered
          </span>
          <span className="hidden sm:block w-px h-3 bg-white/20" />
          <span className="inline-flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-amber-300" />
            NITA Accredited
          </span>
          <span className="hidden sm:block w-px h-3 bg-white/20" />
          <span className="inline-flex items-center gap-1.5">
            <BadgeCheck className="w-3.5 h-3.5 text-blue-200" />
            NTSA Approved
          </span>
        </motion.div>
      </motion.div>

      {/* ============================================================
          CURVED BOTTOM SEPARATOR (mirrors top)
      ============================================================ */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-8 sm:h-12"
      >
        <svg
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
          className="w-full h-full"
          fill="none"
        >
          <path
            d="M0,60 C360,0 1080,0 1440,60 L1440,60 L0,60 Z"
            fill="white"
            opacity="0.06"
          />
        </svg>
      </div>
    </section>
  );
};

export default CTASection;