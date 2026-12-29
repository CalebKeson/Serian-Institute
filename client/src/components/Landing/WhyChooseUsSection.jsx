import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router';
import {
  Users,
  Target,
  BadgeCheck,
  Calendar,
  Briefcase,
  Wallet,
  Building2,
  Award,
  ArrowRight,
  Phone,
} from 'lucide-react';
import {
  fadeInUp,
  staggerContainerSlow,
} from './animations';

const WhyChooseUsSection = () => {
  const navigate = useNavigate();

  const reasons = [
    {
      icon: Users,
      title: 'Expert Instructors',
      description:
        'Learn from industry professionals with years of real-world experience in their fields.',
    },
    {
      icon: Target,
      title: 'Practical Training',
      description:
        'Hands-on learning in modern workshops and labs — because skills are built by doing.',
    },
    {
      icon: BadgeCheck,
      title: 'TVETA-Accredited Programs',
      description:
        'Nationally recognized certifications that employers trust and respect across Kenya.',
    },
    {
      icon: Calendar,
      title: 'Flexible Schedules',
      description:
        'Day and evening classes designed to fit around work, family, and life commitments.',
    },
    {
      icon: Briefcase,
      title: 'Career Support & Job Placement',
      description:
        'CV workshops, interview prep, and direct connections with hiring employers.',
    },
    {
      icon: Wallet,
      title: 'Affordable Fees & Payment Plans',
      description:
        'Quality education with flexible installment options that ease the financial load.',
    },
    {
      icon: Building2,
      title: 'Modern Facilities',
      description:
        'Contemporary labs, workshops, library, and learning spaces built for real learning.',
    },
    {
      icon: Award,
      title: 'Industry Certification',
      description:
        'Earn nationally and internationally recognized certificates that open doors.',
    },
  ];

  return (
    <section
      aria-labelledby="why-choose-heading"
      className="
        relative
        w-full
        py-16
        sm:py-20
        md:py-24
        lg:py-28
        bg-gradient-to-b
        from-white
        via-purple-50/30
        to-white
        overflow-hidden
      "
    >
      {/* Decorative background blurs */}
      <div className="pointer-events-none absolute -top-32 -right-32 w-96 h-96 rounded-full bg-purple-200/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-blue-200/20 blur-3xl" />

      <div className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10">

        {/* ============================================================
            HEADER — centered at top
        ============================================================ */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={staggerContainerSlow}
          className="text-center max-w-3xl mx-auto mb-12 md:mb-16"
        >
          {/* Overline */}
          <motion.div
            variants={fadeInUp}
            className="flex items-center justify-center gap-3 mb-4"
          >
            <span className="block w-10 h-[2px] bg-gradient-to-r from-purple-500 to-blue-600" />
            <span className="text-xs sm:text-sm font-bold tracking-[0.2em] uppercase text-purple-700">
              Why Choose Us
            </span>
            <span className="block w-10 h-[2px] bg-gradient-to-r from-blue-600 to-purple-500" />
          </motion.div>

          {/* Heading */}
          <motion.h2
            id="why-choose-heading"
            variants={fadeInUp}
            className="text-3xl sm:text-4xl md:text-4xl lg:text-5xl font-bold leading-[1.15] text-gray-900"
          >
            Why Choose{' '}
            <span className="bg-gradient-to-r from-purple-700 to-blue-800 bg-clip-text text-transparent">
              Serian College
            </span>
          </motion.h2>

          {/* Description */}
          <motion.p
            variants={fadeInUp}
            className="mt-4 text-sm sm:text-base md:text-lg text-gray-600 leading-relaxed max-w-2xl mx-auto"
          >
            We're committed to more than just teaching — we're here to
            launch careers. From accredited programs to hands-on training
            and job placement support, everything we do is designed to
            help you succeed.
          </motion.p>

          {/* CTAs */}
          <motion.div
            variants={fadeInUp}
            className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3"
          >
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="
                group
                inline-flex
                items-center
                justify-center
                gap-2
                px-5
                py-3
                rounded-lg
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
              Visit Campus
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <a
              href="tel:+254116882211"
              className="
                group
                inline-flex
                items-center
                justify-center
                gap-2
                px-5
                py-3
                rounded-lg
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
              Talk to Admissions
            </a>
          </motion.div>
        </motion.div>

        {/* ============================================================
            REASON CARDS — 4-column grid
        ============================================================ */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={staggerContainerSlow}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 md:gap-6"
        >
          {reasons.map((reason, index) => {
            const Icon = reason.icon;
            const number = String(index + 1).padStart(2, '0');

            return (
              <motion.div
                key={reason.title}
                variants={fadeInUp}
                whileHover={{ y: -6 }}
                transition={{ duration: 0.25 }}
                className="
                  group
                  relative
                  bg-white
                  rounded-2xl
                  border
                  border-purple-100
                  p-5
                  sm:p-6
                  hover:border-purple-200
                  hover:shadow-2xl
                  hover:shadow-purple-200/40
                  transition-all
                  duration-300
                  flex
                  flex-col
                "
              >
                {/* Top row — number + icon */}
                <div className="flex items-start justify-between mb-4">
                  {/* Icon Chip */}
                  <div
                    className="
                      w-11
                      h-11
                      rounded-xl
                      bg-purple-100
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
                      group-hover:shadow-lg
                      group-hover:shadow-purple-300/50
                    "
                  >
                    <Icon className="w-5 h-5" />
                  </div>

                  {/* Number Badge */}
                  <span
                    className="
                      text-xs
                      font-bold
                      tracking-wider
                      text-purple-300
                      group-hover:text-purple-500
                      transition-colors
                      duration-300
                    "
                  >
                    {number}
                  </span>
                </div>

                {/* Title */}
                <h3 className="text-sm sm:text-base font-bold text-gray-900 leading-snug mb-2">
                  {reason.title}
                </h3>

                {/* Description */}
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  {reason.description}
                </p>

                {/* Bottom accent bar — appears on hover */}
                <div
                  className="
                    absolute
                    bottom-0
                    left-5
                    right-5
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

      </div>
    </section>
  );
};

export default WhyChooseUsSection;