// src/components/Dashboard/Panel.jsx
// A box on the dashboard. Shows a grey outline until `data` arrives, or a way to
// try again if it could not be loaded. Faded while newer data is on its way.

import React from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';

const Grey = ({ className = '', style }) => <div className={`bg-gray-200 rounded ${className}`} style={style} />;

const Bars = () => (
  <div className="h-56 flex items-end gap-3">
    {[45, 70, 30, 85, 55, 95, 40, 65].map((height, i) => (
      <Grey key={i} className="flex-1" style={{ height: `${height}%` }} />
    ))}
  </div>
);

const Rows = () => (
  <div className="space-y-5">
    {[0, 1, 2, 3, 4].map(row => (
      <div key={row} className="flex items-center gap-3">
        <Grey className="h-9 w-9 rounded-full flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <Grey className="h-3 w-1/2" />
          <Grey className="h-3 w-3/4" />
        </div>
      </div>
    ))}
  </div>
);

const Ring = () => (
  <div className="h-56 flex items-center justify-center">
    <div className="h-44 w-44 rounded-full border-[1.75rem] border-gray-200" />
  </div>
);

const OUTLINES = { bars: Bars, rows: Rows, ring: Ring };

const Panel = ({ title, note, link, outline = 'rows', data, failed, onRetry, isStale, className = '', children }) => {
  const Outline = OUTLINES[outline];
  return (
    <section className={`bg-white rounded-2xl border border-gray-200 shadow-sm p-5 min-w-0 flex flex-col transition-opacity ${isStale ? 'opacity-60' : ''} ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h2 className="font-semibold text-gray-900">{title}</h2>
          {note && <p className="text-sm text-gray-500 mt-0.5">{note}</p>}
        </div>
        {link && (
          <Link to={link.to} className="no-print text-sm font-medium text-blue-600 hover:text-blue-800 whitespace-nowrap inline-flex items-center">
            {link.label}
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        )}
      </div>
      <div className="flex-1 flex flex-col justify-center">
        {data ? children(data) : failed ? (
          <div className="py-10 text-center text-sm text-gray-600">
            <p>This could not be loaded.</p>
            <button type="button" onClick={onRetry} className="mt-2 font-medium text-blue-600 hover:text-blue-800">
              Try again
            </button>
          </div>
        ) : (
          <div role="status">
            <span className="sr-only">Loading {title}</span>
            <div aria-hidden="true" className="animate-pulse"><Outline /></div>
          </div>
        )}
      </div>
    </section>
  );
};

export const Empty = ({ children }) => <p className="py-10 text-center text-sm text-gray-500">{children}</p>;

export default Panel;
