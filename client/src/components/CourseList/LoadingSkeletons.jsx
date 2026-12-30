// src/components/CourseList/LoadingSkeletons.jsx
// Grey outlines of the course pages, shown while their data loads.
import React from "react";

const Bar = ({ className = "" }) => (
  <div className={`bg-gray-200 rounded ${className}`} />
);

const Loading = ({ children }) => (
  <div role="status">
    <span className="sr-only">Loading</span>
    <div aria-hidden="true" className="animate-pulse">
      {children}
    </div>
  </div>
);

const cardClass = "bg-white rounded-xl shadow-sm border border-gray-200 mb-6 overflow-hidden";

export const CourseListSkeleton = () => (
  <Loading>
    {[0, 1, 2].map((card) => (
      <div key={card} className={cardClass}>
        <div className="px-5 py-4 border-b border-gray-200 flex items-center gap-3">
          <Bar className="h-4 w-44" />
          <Bar className="h-4 w-10" />
          <Bar className="h-3 w-20" />
        </div>
        <div className="divide-y divide-gray-100">
          {[0, 1, 2].map((row) => (
            <div key={row} className="px-5 py-4 flex items-center justify-between gap-6">
              <Bar className="h-4 w-1/4" />
              <Bar className="h-4 w-20 hidden sm:block" />
              <Bar className="h-4 w-16 hidden md:block" />
              <div className="space-y-2 hidden md:block">
                <Bar className="h-3 w-36" />
                <Bar className="h-3 w-36" />
              </div>
              <Bar className="h-4 w-24" />
              <Bar className="h-4 w-12" />
            </div>
          ))}
        </div>
      </div>
    ))}
  </Loading>
);

// `sections` is the number of fields in each card of the form
export const FormSkeleton = ({ sections }) => (
  <Loading>
    {sections.map((fields, card) => (
      <div key={card} className={`${cardClass} p-6`}>
        <Bar className="h-5 w-32 mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-5">
          {Array.from({ length: fields }, (_, field) => (
            <div key={field}>
              <Bar className="h-3 w-28 mb-2" />
              <Bar className="h-10 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    ))}
    <div className="flex justify-end gap-3">
      <Bar className="h-9 w-20 rounded-lg" />
      <Bar className="h-9 w-24 rounded-lg" />
    </div>
  </Loading>
);
