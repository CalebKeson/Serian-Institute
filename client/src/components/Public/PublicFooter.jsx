// src/components/Public/PublicFooter.jsx

import React from 'react';
import { Link } from 'react-router';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { ADDRESS, COLLEGE, EMAIL, EMAIL_LINK, HOURS, PHONE, PHONE_LINK } from '../../utils/college';

const LINKS = [
  ['/', 'Home'], ['/our-courses', 'Courses'], ['/about/tveta-accreditation', 'Accreditation'],
  ['/verify', 'Check a certificate'], ['/contact', 'Contact'], ['/login', 'Log in']
];

const Row = ({ icon, children }) => {
  const Icon = icon;
  return <li className="flex items-start gap-3"><Icon className="w-5 h-5 mt-0.5 flex-shrink-0 text-blue-300" /><span className="min-w-0 break-words">{children}</span></li>;
};

const PublicFooter = () => (
  <footer className="bg-slate-900 text-slate-300">
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid gap-10 md:grid-cols-4 text-base">
      <div className="md:col-span-2 max-w-md">
        <p className="text-lg font-semibold text-white">{COLLEGE}</p>
        <p className="mt-3">Practical skills, taught by people who use them, in Tuala, Ongata Rongai.</p>
      </div>
      <nav aria-label="Pages">
        <h2 className="font-semibold text-white">Pages</h2>
        <ul className="mt-3 space-y-2">
          {LINKS.map(([to, name]) => <li key={to}><Link to={to} className="hover:text-white hover:underline">{name}</Link></li>)}
        </ul>
      </nav>
      <div>
        <h2 className="font-semibold text-white">Reach us</h2>
        <ul className="mt-3 space-y-3">
          <Row icon={Phone}><a href={PHONE_LINK} className="hover:text-white hover:underline">{PHONE}</a></Row>
          <Row icon={Mail}><a href={EMAIL_LINK} className="hover:text-white hover:underline break-all">{EMAIL}</a></Row>
          <Row icon={MapPin}>{ADDRESS.map(line => <span key={line} className="block">{line}</span>)}</Row>
          <Row icon={Clock}>{HOURS.map(line => <span key={line} className="block">{line}</span>)}</Row>
        </ul>
      </div>
    </div>
    <p className="border-t border-white/10 px-4 py-5 text-center text-sm">© {new Date().getFullYear()} {COLLEGE}. All rights reserved.</p>
  </footer>
);

export default PublicFooter;
