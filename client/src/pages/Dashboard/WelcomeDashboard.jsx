// src/pages/Dashboard/WelcomeDashboard.jsx
// The first page for everyone without a dashboard of their own: links to the
// pages their role can open.

import React from 'react';
import { Link } from 'react-router';
import { useAuthStore } from '../../stores/authStore';
import { getSections } from '../../components/Layout/navigation';

const WelcomeDashboard = () => {
  const { user } = useAuthStore();
  const links = getSections(user.role)
    .flatMap(section => section.items.flatMap(item => item.submenu || [item]))
    .filter(link => link.href !== '/dashboard');

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Welcome, {user.name}</h1>
      <p className="mt-1 text-gray-600">Where would you like to go?</p>
      <div className="mt-6 grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {links.map(({ name, href, icon }) => {
          const Icon = icon;
          return (
            <Link key={href} to={href} className="flex items-center gap-4 p-5 bg-white rounded-2xl border border-gray-200 shadow-sm hover:border-blue-300 hover:shadow-md">
              <span className="h-11 w-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center flex-shrink-0">
                <Icon className="w-5 h-5" />
              </span>
              <span className="font-medium text-gray-900">{name}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default WelcomeDashboard;
