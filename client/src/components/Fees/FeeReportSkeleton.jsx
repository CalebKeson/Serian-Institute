// src/components/Fees/FeeReportSkeleton.jsx
// Grey outline of the chosen fee report, shown while its data loads.
import React from 'react';

const Bar = ({ className = '' }) => <div className={`bg-gray-200 rounded ${className}`} />;

const Section = ({ children, className = '' }) => (
  <div className={`bg-white rounded-2xl shadow-sm border border-gray-200 p-5 ${className}`}>
    <Bar className="h-4 w-44 mb-6" />
    {children}
  </div>
);

const Summary = () => (
  <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
    {[0, 1, 2, 3].map(card => (
      <div key={card} className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
        <Bar className="h-3 w-24" />
        <Bar className="mt-5 h-6 w-32" />
        <Bar className="mt-3 h-3 w-28" />
      </div>
    ))}
  </div>
);

const Donut = ({ className }) => <div className={`rounded-full border-gray-200 mx-auto ${className}`} />;

const Trend = () => (
  <div className="grid xl:grid-cols-3 gap-5">
    <Section className="xl:col-span-2">
      <div className="h-80 flex items-end gap-3">
        {[45, 70, 30, 85, 55, 95, 40, 65, 50, 75].map((height, i) => (
          <div key={i} className="flex-1 bg-gray-200 rounded-t" style={{ height: `${height}%` }} />
        ))}
      </div>
    </Section>
    <Section>
      <Donut className="h-44 w-44 border-[1.75rem]" />
    </Section>
  </div>
);

const Bars = () => (
  <Section>
    <div className="h-72 flex items-end gap-6">
      {[60, 85, 45, 95, 70].map((height, i) => (
        <div key={i} className="flex-1 flex justify-center items-end h-full">
          <div className="w-6 bg-gray-200 rounded-t" style={{ height: `${height}%` }} />
        </div>
      ))}
    </div>
  </Section>
);

const Table = () => (
  <Section>
    <div className="divide-y divide-gray-100">
      {[0, 1, 2, 3, 4].map(row => (
        <div key={row} className="py-4 flex items-center justify-between gap-6">
          <Bar className="h-4 w-1/4" />
          <Bar className="h-4 w-28 hidden sm:block" />
          <Bar className="h-4 w-32 hidden md:block" />
          <Bar className="h-4 w-20" />
          <Bar className="h-4 w-16" />
        </div>
      ))}
    </div>
  </Section>
);

const FeeReportSkeleton = ({ type }) => (
  <div role="status">
    <span className="sr-only">Loading the report</span>
    <div aria-hidden="true" className="animate-pulse space-y-5">
      {(type === 'collection' || type === 'outstanding') && <Summary />}
      {(type === 'collection' || type === 'trend') && <Trend />}
      {type === 'comparison' && <Bars />}
      {type === 'method' && (
        <Section>
          <Donut className="h-44 w-44 border-[1.75rem]" />
        </Section>
      )}
      {['collection', 'outstanding', 'comparison'].includes(type) && <Table />}
    </div>
  </div>
);

export default FeeReportSkeleton;
