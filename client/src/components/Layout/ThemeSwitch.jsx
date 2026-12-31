// src/components/Layout/ThemeSwitch.jsx
// Dark mode on or off: a row with a switch in the menu, or only an icon.

import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useIsDark, useThemeStore } from '../../utils/theme';

const ThemeSwitch = ({ iconOnly, className = '' }) => {
  const isDark = useIsDark();
  const setTheme = useThemeStore(s => s.setTheme);
  const Icon = isDark ? Sun : Moon;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark mode"
      title={iconOnly ? (isDark ? 'Switch to light mode' : 'Switch to dark mode') : undefined}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className={`flex items-center ${className}`}
    >
      {iconOnly ? <Icon className="w-5 h-5" /> : (
        <>
          <Moon className="w-4 h-4" />
          <span className="ml-3 flex-1 text-left">Dark mode</span>
          <span className={`flex w-9 h-5 p-0.5 rounded-full transition-colors ${isDark ? 'bg-blue-600' : 'bg-white/20'}`}>
            <span className={`w-4 h-4 rounded-full bg-[#fff] transition-transform ${isDark ? 'translate-x-4' : ''}`} />
          </span>
        </>
      )}
    </button>
  );
};

export default ThemeSwitch;
