// src/components/Dashboard/Figure.jsx
// One headline number. A grey outline until it is ready, and a link when given `to`.

import React from 'react';
import { Link } from 'react-router';

const Figure = ({ label, value, note, icon, color, to, isMain, isReady = true, failed }) => {
  const Icon = icon;
  const Box = to ? Link : 'div';
  const grey = isMain ? 'bg-[#fff]/30' : 'bg-gray-200';
  return (
    <Box
      {...(to && { to })}
      className={`block rounded-2xl p-5 border shadow-sm min-w-0 ${to ? 'hover:shadow-md' : ''} ${
        isMain ? 'bg-gradient-to-br from-blue-600 to-indigo-700 border-transparent text-white' : 'bg-white border-gray-200 text-gray-900'}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className={`text-sm font-medium ${isMain ? 'text-blue-50' : 'text-gray-600'}`}>{label}</span>
        <span className={`h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0 ${isMain ? 'bg-[#fff]/20' : color}`}>
          <Icon className="w-5 h-5" />
        </span>
      </div>
      {isReady ? (
        <>
          <p className="mt-2 text-2xl font-bold">{value}</p>
          <p className={`mt-1 text-sm ${isMain ? 'text-blue-50' : 'text-gray-500'}`}>{note}</p>
        </>
      ) : failed ? <p className="mt-4 text-sm">Could not be loaded</p> : (
        <div className="animate-pulse" aria-hidden="true">
          <div className={`mt-3 h-6 w-32 rounded ${grey}`} />
          <div className={`mt-3 h-3 w-24 rounded ${grey}`} />
        </div>
      )}
    </Box>
  );
};

export default Figure;
