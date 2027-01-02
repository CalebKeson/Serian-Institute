// src/components/Layout/PublicLayout.jsx
// Around every page of the website: its bar at the top and its footer.

import React from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { useIsDark } from '../../utils/theme';
import PublicFooter from '../Public/PublicFooter';
import PublicHeader from '../Public/PublicHeader';

const PublicLayout = () => (
  <div id="page" className={`min-h-screen flex flex-col text-gray-900 [background:var(--page)] ${useIsDark() ? 'dark' : ''}`}>
    <ScrollRestoration />
    <PublicHeader />
    <main id="main-content" className="flex-1 min-w-0 flex flex-col"><Outlet /></main>
    <PublicFooter />
  </div>
);

export default PublicLayout;
