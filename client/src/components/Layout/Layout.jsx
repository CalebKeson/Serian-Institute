// src/components/Layout/Layout.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { Link, ScrollRestoration, useLocation } from 'react-router';
import { Bell, Menu } from 'lucide-react';
import Sidebar from './Sidebar';
import ThemeSwitch from './ThemeSwitch';
import { useNotificationStore } from '../../stores/notificationStore';
import { hasDarkMode, useIsDark } from '../../utils/theme';

const ICONS_ONLY_KEY = 'sidebar-icons-only';
const LARGE_SCREEN = '(min-width: 1024px)'; // the same width as Tailwind's lg

const readIconsOnly = () => {
  try {
    return localStorage.getItem(ICONS_ONLY_KEY) === 'true';
  } catch {
    return false;
  }
};

const Layout = ({ children }) => {
  const [iconsOnly, setIconsOnly] = useState(readIconsOnly);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLarge, setIsLarge] = useState(() => window.matchMedia(LARGE_SCREEN).matches);
  const unread = useNotificationStore(s => s.unreadCount);

  const { pathname } = useLocation();
  const isDark = useIsDark() && hasDarkMode(pathname);

  const closeMenu = useCallback(() => setIsMenuOpen(false), []);

  const toggleIcons = () => {
    setIconsOnly(!iconsOnly);
    try {
      localStorage.setItem(ICONS_ONLY_KEY, String(!iconsOnly));
    } catch { /* storage is off: remembered until the page reloads */ }
  };

  useEffect(() => {
    const query = window.matchMedia(LARGE_SCREEN);
    const onChange = () => {
      setIsLarge(query.matches);
      setIsMenuOpen(false);
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  // While the menu covers the page, the page behind it stays still
  useEffect(() => {
    if (!isMenuOpen) return;
    const onKey = (e) => e.key === 'Escape' && closeMenu();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isMenuOpen, closeMenu]);

  return (
    <div className="flex min-h-screen">
      {/* A new page starts at its top; going back returns to where you were */}
      <ScrollRestoration />

      {isMenuOpen && <div className="lg:hidden fixed inset-0 z-40 bg-black/60" onClick={closeMenu} aria-hidden="true" />}
      <Sidebar iconsOnly={iconsOnly && isLarge} onToggleIcons={toggleIcons} isOpen={isMenuOpen} onClose={closeMenu} />

      <div id="page" className={`flex-1 flex flex-col min-w-0 text-gray-900 [background:var(--page)] ${isDark ? 'dark' : ''}`}>
        <header className="lg:hidden sticky top-0 z-30 flex items-center h-14 px-2 bg-white border-b border-gray-200 shadow-sm">
          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            aria-label="Open the menu"
            aria-expanded={isMenuOpen}
            aria-controls="sidebar"
            className="flex items-center justify-center h-11 w-11 text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            <Menu className="w-6 h-6" />
          </button>
          <Link to="/dashboard" className="flex items-center min-w-0 ml-1">
            <span className="h-8 w-8 mr-2 flex-shrink-0 bg-gradient-to-r from-blue-600 to-indigo-700 rounded-lg flex items-center justify-center text-white font-bold text-xs">SC</span>
            <span className="font-semibold text-gray-900 truncate">Serian College</span>
          </Link>
          <ThemeSwitch iconOnly className="justify-center h-11 w-11 ml-auto text-gray-600 hover:bg-gray-100 rounded-lg" />
          <Link
            to="/notifications"
            aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
            className="relative flex items-center justify-center h-11 w-11 text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            <Bell className="w-5 h-5" />
            {unread > 0 && (
              <span className="absolute top-1.5 right-1 h-4 min-w-4 px-0.5 bg-red-600 rounded-full flex items-center justify-center text-white text-[10px] font-bold">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Link>
        </header>

        <main className="flex-1 min-w-0 overflow-x-clip" id="main-content">
          <div className="p-3 sm:p-4 md:p-5 lg:p-6">{children}</div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
