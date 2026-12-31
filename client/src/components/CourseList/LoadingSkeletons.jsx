// src/components/CourseList/LoadingSkeletons.jsx
// The grey outline of the course list, shown while it loads.
import React from "react";

const Bar = ({ className = "" }) => (
  <div className={`bg-gray-200 rounded ${className}`} />
);

const Loading = ({ children }) => (
  <div role="status">
    <span className="sr-only">Loading</span>
    <div aria-hidden="true" className="animate-pulse space-y-5">
      {children}
    </div>
  </div>
);

const cardClass = "bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden";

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
