// src/utils/theme.js
// Light or dark, remembered on this device. 'auto' follows the device's own setting.

import { useSyncExternalStore } from 'react';
import { create } from 'zustand';

const KEY = 'theme';
const THEMES = ['light', 'dark', 'auto'];

const readTheme = () => {
  try {
    const saved = localStorage.getItem(KEY);
    return THEMES.includes(saved) ? saved : 'light';
  } catch {
    return 'light';
  }
};

export const useThemeStore = create((set) => ({
  theme: readTheme(),
  setTheme: (theme) => {
    set({ theme });
    try {
      localStorage.setItem(KEY, theme);
    } catch { /* storage is off: remembered until the page reloads */ }
  }
}));

const deviceIsDark = window.matchMedia('(prefers-color-scheme: dark)');
const watchDevice = (onChange) => {
  deviceIsDark.addEventListener('change', onChange);
  return () => deviceIsDark.removeEventListener('change', onChange);
};

/** Whether dark was chosen, by the person or by their device */
export const useIsDark = () => {
  const theme = useThemeStore(s => s.theme);
  const isDeviceDark = useSyncExternalStore(watchDevice, () => deviceIsDark.matches);
  return theme === 'dark' || (theme === 'auto' && isDeviceDark);
};

// Pages checked in dark mode so far. The others stay light until they are redesigned.
const DARK_PAGES = [
  /^\/dashboard$/, /^\/fees(\/|$)/, /^\/my-fees$/, /^\/instructor\/.+\/fees$/, /^\/settings$/,
  /^\/students(\/|$)/, /^\/courses(\/|$)/, /^\/course-list(\/|$)/, /^\/instructors(\/|$)/,
  /^\/attendance$/, /^\/grades$/, /^\/events(\/|$)/,
  /^\/income(\/|$)/, /^\/expenses(\/|$)/, /^\/directors(\/|$)/, /^\/financial(-dashboard$|\/)/,
  /^\/enquiries$/, /^\/enquiry-analytics$/, /^\/requests(\/|$)/, /^\/referrers$/, /^\/referral-report$/,
  /^\/users$/, /^\/profile$/, /^\/notifications$/
];

export const hasDarkMode = (pathname) => DARK_PAGES.some(page => page.test(pathname.replace(/(.)\/$/, '$1')));
