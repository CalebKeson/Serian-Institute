// src/components/Fees/FeeReportSkeleton.jsx
// Grey outline of the chosen fee report, shown while its data loads.
import React from 'react';

const Bar = ({ className = '' }) => <div className={`bg-gray-200 rounded ${className}`} />;

const Section = ({ children }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
    <div className="px-6 py-5 bg-gray-50 flex items-center gap-2">
      <Bar className="h-5 w-5" />
      <Bar className="h-4 w-44" />
    </div>
    <div className="p-6">{children}</div>
  </div>
);

const Summary = () => (
  <Section>
    <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
      {[0, 1, 2, 3, 4].map(card => (
        <div key={card} className="bg-gray-50 rounded-lg p-4 space-y-3">
          <Bar className="h-3 w-20" />
          <Bar className="h-6 w-28" />
        </div>
      ))}
    </div>
    <Bar className="h-3 w-full rounded-full mt-6" />
  </Section>
);

const Donut = ({ className }) => <div className={`rounded-full border-gray-200 mx-auto ${className}`} />;

const Trend = () => (
  <Section>
    <div className="flex flex-col lg:flex-row items-center gap-6">
      <div className="lg:w-1/3">
        <Donut className="h-48 w-48 border-[40px]" />
      </div>
      <div className="w-full lg:w-2/3 h-80 flex items-end gap-3">
        {[45, 70, 30, 85, 55, 95, 40, 65, 50, 75].map((height, i) => (
          <div key={i} className="flex-1 bg-gray-200 rounded-t" style={{ height: `${height}%` }} />
        ))}
      </div>
    </div>
  </Section>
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
    <div aria-hidden="true" className="animate-pulse">
      {(type === 'collection' || type === 'outstanding') && <Summary />}
      {(type === 'collection' || type === 'trend') && <Trend />}
      {type === 'comparison' && <Bars />}
      {type === 'method' && (
        <Section>
          <Donut className="h-72 w-72 border-[56px] my-10" />
        </Section>
      )}
      {['collection', 'outstanding', 'comparison'].includes(type) && <Table />}
    </div>
  </div>
);

export default FeeReportSkeleton;
