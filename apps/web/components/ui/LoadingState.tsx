import React from 'react';
import { cn } from '@/lib/cn';

export function LoadingState({
  label = 'Loading...',
  rows = 3,
  className,
}: {
  label?: string;
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn('space-y-4', className)} aria-busy="true" aria-label={label}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-white border border-surface-border/90 p-5 shadow-card space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-20 rounded-md skeleton-shimmer" />
              <div className="h-9 w-9 rounded-xl skeleton-shimmer" />
            </div>
            <div className="h-7 w-24 rounded-lg skeleton-shimmer" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-white border border-surface-border/90 p-5 shadow-card space-y-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="h-11 rounded-xl skeleton-shimmer" />
        ))}
      </div>
    </div>
  );
}
