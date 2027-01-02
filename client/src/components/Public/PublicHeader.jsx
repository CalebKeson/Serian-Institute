// src/components/Public/PublicHeader.jsx
// The bar at the top of the website. Small screens get a menu button.

import React, { useState } from 'react';
import { Link, NavLink } from 'react-router';
import { LogIn, Mail, Menu, Phone, X } from 'lucide-react';
import { COLLEGE, EMAIL, EMAIL_LINK, PHONE, PHONE_LINK } from '../../utils/college';
import ThemeSwitch from '../Layout/ThemeSwitch';

const LINKS = [
  ['/', 'Home'], ['/our-courses', 'Courses'], ['/about/tveta-accreditation', 'Accreditation'],
  ['/verify', 'Check a certificate'], ['/contact', 'Contact']
];
const ICON = 'flex items-center justify-center h-11 w-11 rounded-lg text-gray-600 hover:bg-gray-100';
const APPLY = 'items-center justify-center h-11 px-5 rounded-lg text-base font-semibold text-white bg-blue-600 hover:bg-blue-700';
const LOGIN = 'items-center justify-center h-11 px-4 rounded-lg text-base font-medium text-gray-700 hover:bg-gray-100';

const PublicHeader = () => {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200" onKeyDown={event => event.key === 'Escape' && close()}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-2">
        <Link to="/" onClick={close} className="mr-auto flex-shrink-0 rounded-lg dark:bg-[#fff] dark:px-2 dark:py-1">
          <img src="/images/logo.png" alt={COLLEGE} width="300" height="150" className="h-12 w-auto dark:h-10" />
        </Link>
        <nav aria-label="Main" className="hidden lg:flex items-center gap-1">
          {LINKS.map(([to, name]) => (
            <NavLink
              key={to} to={to} end={to === '/'}
              className={({ isActive }) => `px-3 py-2 rounded-lg text-base font-medium whitespace-nowrap ${isActive ? 'text-blue-700 bg-blue-50' : 'text-gray-700 hover:bg-gray-100'}`}
            >
              {name}
            </NavLink>
          ))}
        </nav>
        <ThemeSwitch iconOnly className={`justify-center ${ICON}`} />
        <Link to="/login" className={`hidden sm:flex ${LOGIN}`}><LogIn className="w-4 h-4 mr-2" />Log in</Link>
        <Link to="/contact" className={`hidden sm:flex ${APPLY}`}>Apply</Link>
        <button
          type="button" onClick={() => setIsOpen(!isOpen)} aria-expanded={isOpen} aria-controls="public-menu"
          aria-label={isOpen ? 'Close the menu' : 'Open the menu'} className={`lg:hidden ${ICON}`}
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {isOpen && (
        <div id="public-menu" className="lg:hidden absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto bg-white border-y border-gray-200 shadow-lg">
          <nav aria-label="Main" className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
            {LINKS.map(([to, name]) => (
              <NavLink
                key={to} to={to} end={to === '/'} onClick={close}
                className={({ isActive }) => `block px-3 py-3 rounded-lg text-base font-medium ${isActive ? 'text-blue-700 bg-blue-50' : 'text-gray-800 hover:bg-gray-100'}`}
              >
                {name}
              </NavLink>
            ))}
            <div className="sm:hidden mt-3 grid grid-cols-2 gap-2">
              <Link to="/login" onClick={close} className={`flex border border-gray-300 ${LOGIN}`}>Log in</Link>
              <Link to="/contact" onClick={close} className={`flex ${APPLY}`}>Apply</Link>
            </div>
            <div className="mt-4 pt-4 px-3 border-t border-gray-200 space-y-3 text-base text-gray-700">
              <a href={PHONE_LINK} className="flex items-center"><Phone className="w-4 h-4 mr-3" />{PHONE}</a>
              <a href={EMAIL_LINK} className="flex items-center break-all"><Mail className="w-4 h-4 mr-3 flex-shrink-0" />{EMAIL}</a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

export default PublicHeader;
