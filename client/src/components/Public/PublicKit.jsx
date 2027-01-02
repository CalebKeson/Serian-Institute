// src/components/Public/PublicKit.jsx
// The pieces every page of the website is made of.

import React from 'react';
import { Link } from 'react-router';

const BUTTON = 'inline-flex items-center justify-center min-h-12 px-6 py-2.5 rounded-xl text-base font-semibold text-center';
const LOOKS = {
  main: `${BUTTON} text-white bg-blue-600 hover:bg-blue-700 shadow-sm`,
  plain: `${BUTTON} text-gray-800 bg-white border border-gray-300 hover:border-blue-400 hover:text-blue-700`
};

/** A link that looks like a button. `to` is a page here; `href` is anything else, such as a phone number. */
export const ButtonLink = ({ to, href, look = 'main', icon, children }) => {
  const Icon = icon;
  const inside = <>{Icon && <Icon className="w-5 h-5 mr-2 flex-shrink-0" />}{children}</>;
  return href ? <a href={href} className={LOOKS[look]}>{inside}</a> : <Link to={to} className={LOOKS[look]}>{inside}</Link>;
};

export const Section = ({ id, label, isTinted, className = '', children }) => (
  <section id={id} aria-label={label} className={`scroll-mt-20 py-12 sm:py-16 lg:py-20 ${isTinted ? 'bg-white border-y border-gray-200' : ''}`}>
    <div className={`max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>
  </section>
);

/** The name of a page or a part of it. `isPage` is for the one at the top of a page. */
export const Heading = ({ eyebrow, title, note, isPage }) => {
  const Title = isPage ? 'h1' : 'h2';
  return (
    <div className="max-w-3xl">
      {eyebrow && <p className="text-sm font-semibold text-blue-700">{eyebrow}</p>}
      <Title className={`mt-2 font-bold tracking-tight text-gray-900 text-balance ${isPage ? 'text-3xl sm:text-4xl lg:text-5xl' : 'text-2xl sm:text-3xl lg:text-4xl'}`}>{title}</Title>
      {note && <p className="mt-4 text-base sm:text-lg text-gray-600">{note}</p>}
    </div>
  );
};

/** A picture of something with a title and a few words */
export const Point = ({ icon, title, children }) => {
  const Icon = icon;
  return (
    <div className="min-w-0 p-6 bg-white rounded-2xl border border-gray-200 shadow-sm">
      <span className="h-11 w-11 rounded-xl flex items-center justify-center bg-blue-50 text-blue-700"><Icon className="w-5 h-5" /></span>
      <h3 className="mt-4 text-lg font-semibold text-gray-900">{title}</h3>
      <div className="mt-1.5 text-base text-gray-600">{children}</div>
    </div>
  );
};
