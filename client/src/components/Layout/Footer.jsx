import React from 'react';
import { Link } from 'react-router';
import { motion } from 'framer-motion';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  Youtube,
  ArrowRight,
} from 'lucide-react';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  /* =========================================================
     DATA
  ========================================================= */

  const quickLinks = [
    { name: 'Home', href: '/' },
    { name: 'About Us', href: '/about' },
    { name: 'Admissions', href: '/admissions' },
    { name: 'E-Learning', href: '/e-learning' },
    { name: 'Contact Us', href: '/contact' },
  ];

  const schools = [
    { name: 'Computing & ICT', href: '/departments/computing-ict' },
    { name: 'Business', href: '/departments/business' },
    { name: 'Engineering', href: '/departments/engineering' },
    { name: 'Hospitality', href: '/departments/hospitality' },
    { name: 'Health', href: '/departments/health' },
    { name: 'Driving', href: '/departments/driving' },
  ];

  const socials = [
    {
      name: 'Facebook',
      icon: Facebook,
      hover: 'hover:bg-blue-600',
    },
    {
      name: 'Twitter',
      icon: Twitter,
      hover: 'hover:bg-sky-500',
    },
    {
      name: 'Instagram',
      icon: Instagram,
      hover: 'hover:bg-pink-600',
    },
    {
      name: 'LinkedIn',
      icon: Linkedin,
      hover: 'hover:bg-blue-700',
    },
    {
      name: 'YouTube',
      icon: Youtube,
      hover: 'hover:bg-red-600',
    },
  ];

  /* =========================================================
     REUSABLE INFO ROW (with hover treatment)
  ========================================================= */

  const InfoRow = ({ icon: Icon, label, children }) => (
    <li>
      <div className="group flex items-start gap-3 cursor-default">
        <span
          className="
            w-9 h-9
            rounded-lg
            bg-slate-800/80
            border
            border-slate-700/50
            flex
            items-center
            justify-center
            text-purple-400
            flex-shrink-0
            transition-all
            duration-300
            group-hover:bg-gradient-to-br
            group-hover:from-purple-600
            group-hover:to-blue-700
            group-hover:text-white
            group-hover:border-purple-600
            group-hover:shadow-lg
            group-hover:shadow-purple-500/30
            group-hover:-translate-y-0.5
          "
        >
          <Icon className="w-4 h-4" />
        </span>
        <span className="min-w-0 pt-1">
          <span
            className="
              block
              text-[10px]
              font-bold
              tracking-wider
              uppercase
              text-slate-500
              transition-colors
              duration-300
              group-hover:text-purple-300
            "
          >
            {label}
          </span>
          {children}
        </span>
      </div>
    </li>
  );

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <footer className="relative w-full bg-slate-950 text-slate-300 overflow-hidden">

      {/* Top gradient hairline */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-500/50 to-transparent" />

      {/* Decorative background blur */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-purple-600/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-blue-600/10 blur-3xl" />

      <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-14 sm:pt-16 pb-8">

        {/* ============================================================
            MAIN GRID — 4 columns
        ============================================================ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 pb-12 border-b border-slate-800">

          {/* ============ COLUMN 1 — BRAND ============ */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-5">

            {/* Name only — no logo */}
            <Link to="/" className="group inline-block">
              <span
                className="
                  block
                  text-base
                  sm:text-lg
                  font-bold
                  text-white
                  leading-snug
                  transition-colors
                  duration-300
                  group-hover:text-purple-200
                "
              >
                Serian Business and Technology College
              </span>
              <span
                className="
                  block
                  h-[2px]
                  mt-1
                  w-0
                  group-hover:w-16
                  bg-gradient-to-r
                  from-purple-500
                  to-blue-600
                  rounded-full
                  transition-all
                  duration-500
                "
              />
            </Link>

            {/* Description */}
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Empowering the next generation of professionals with
              industry-aligned education, practical skills, and the
              confidence to build meaningful careers.
            </p>

            {/* Socials — non-navigating for now */}
            <div className="flex flex-wrap gap-2 pt-1">
              {socials.map((social) => {
                const Icon = social.icon;
                return (
                  <motion.a
                    key={social.name}
                    whileHover={{ y: -3, scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    href="#"
                    onClick={(e) => e.preventDefault()}
                    aria-label={social.name}
                    className={`
                      w-9 h-9
                      rounded-lg
                      bg-slate-800/80
                      border
                      border-slate-700/50
                      flex
                      items-center
                      justify-center
                      text-slate-400
                      hover:text-white
                      hover:border-transparent
                      transition-all
                      duration-200
                      cursor-pointer
                      ${social.hover}
                    `}
                  >
                    <Icon className="w-4 h-4" />
                  </motion.a>
                );
              })}
            </div>
          </div>

          {/* ============ COLUMN 2 — QUICK LINKS ============ */}
          <nav
            aria-label="Quick links"
            className="lg:col-span-2 space-y-4"
          >
            <h3 className="text-xs font-bold tracking-[0.15em] uppercase text-white">
              Quick Links
            </h3>
            <ul className="space-y-2.5">
              {quickLinks.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.href}
                    className="
                      group
                      inline-flex
                      items-center
                      gap-1.5
                      text-sm
                      text-slate-400
                      hover:text-purple-300
                      transition-all
                      duration-200
                      hover:translate-x-0.5
                    "
                  >
                    <span
                      className="
                        w-1
                        h-1
                        rounded-full
                        bg-slate-600
                        group-hover:bg-purple-400
                        group-hover:scale-150
                        group-hover:w-2
                        transition-all
                        duration-200
                      "
                    />
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* ============ COLUMN 3 — SCHOOLS ============ */}
          <nav
            aria-label="Our schools"
            className="lg:col-span-3 space-y-4"
          >
            <h3 className="text-xs font-bold tracking-[0.15em] uppercase text-white">
              Our Schools
            </h3>
            <ul className="space-y-2.5">
              {schools.map((school) => (
                <li key={school.name}>
                  <Link
                    to={school.href}
                    className="
                      group
                      inline-flex
                      items-center
                      gap-1.5
                      text-sm
                      text-slate-400
                      hover:text-purple-300
                      transition-all
                      duration-200
                      hover:translate-x-0.5
                    "
                  >
                    <span
                      className="
                        w-1
                        h-1
                        rounded-full
                        bg-slate-600
                        group-hover:bg-purple-400
                        group-hover:scale-150
                        group-hover:w-2
                        transition-all
                        duration-200
                      "
                    />
                    {school.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* ============ COLUMN 4 — CONTACT ============ */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-xs font-bold tracking-[0.15em] uppercase text-white">
              Contact Us
            </h3>

            <ul className="space-y-3.5">
              {/* Phone — read only, with hover */}
              <InfoRow icon={Phone} label="Phone">
                <span className="block text-sm text-slate-300 whitespace-nowrap group-hover:text-white transition-colors duration-300">
                  0116882211
                </span>
              </InfoRow>

              {/* Email — read only, with hover */}
              <InfoRow icon={Mail} label="Email">
                <span className="block text-sm text-slate-300 break-all group-hover:text-white transition-colors duration-300">
                  info@serianinstitute.ac.ke
                </span>
              </InfoRow>

              {/* Location */}
              <InfoRow icon={MapPin} label="Location">
                <span className="block text-sm text-slate-300 leading-snug group-hover:text-white transition-colors duration-300">
                  Tuala, Ongata Rongai
                  <br />
                  Kajiado County, Kenya
                </span>
              </InfoRow>

              {/* Hours */}
              <InfoRow icon={Clock} label="Office Hours">
                <span className="block text-sm text-slate-300 whitespace-nowrap group-hover:text-white transition-colors duration-300">
                  Mon – Fri: 8:00 AM – 5:00 PM
                </span>
                <span className="block text-xs text-slate-500 whitespace-nowrap group-hover:text-slate-400 transition-colors duration-300">
                  Sat: 8:00 AM – 1:00 PM
                </span>
              </InfoRow>
            </ul>

            {/* Small CTA */}
            <Link
              to="/contact"
              className="
                group
                inline-flex
                items-center
                gap-1.5
                text-xs
                font-semibold
                text-purple-400
                hover:text-purple-300
                pt-1
                transition-colors
                duration-200
              "
            >
              Get Directions
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-200" />
            </Link>
          </div>

        </div>

        {/* ============================================================
            BOTTOM BAR
        ============================================================ */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">

          <p className="text-[11px] sm:text-xs text-slate-500">
            © {currentYear} Serian Business and Technology College. All
            rights reserved.
          </p>

          <div className="flex items-center gap-4 text-[11px] sm:text-xs text-slate-500">
            <a
              href="#"
              onClick={(e) => e.preventDefault()}
              className="
                hover:text-purple-300
                transition-all
                duration-200
                cursor-pointer
                hover:underline
                underline-offset-4
              "
            >
              Privacy Policy
            </a>
            <span className="w-px h-3 bg-slate-700" />
            <a
              href="#"
              onClick={(e) => e.preventDefault()}
              className="
                hover:text-purple-300
                transition-all
                duration-200
                cursor-pointer
                hover:underline
                underline-offset-4
              "
            >
              Terms of Service
            </a>
          </div>

        </div>

      </div>
    </footer>
  );
};

export default Footer;