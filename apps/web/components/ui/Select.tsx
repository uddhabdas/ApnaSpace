import React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string | null;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, id, className, children, ...props }, ref) => {
    const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
    return (
      <div className="space-y-1.5 w-full">
        {label && (
          <label htmlFor={selectId} className="block text-xs font-semibold text-ink">
            {label}
            {props.required && <span className="text-status-overdue ml-0.5">*</span>}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            className={cn(
              'w-full h-10 pl-3 pr-8 rounded-[10px] border border-surface-border bg-white text-xs sm:text-sm text-ink appearance-none transition-colors focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:bg-slate-50',
              error && 'border-status-overdue',
              className,
            )}
            {...props}
          >
            {children}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-ink-light pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
        </div>
        {error && <p className="text-[11px] font-medium text-status-overdue">{error}</p>}
      </div>
    );
  },
);

Select.displayName = 'Select';
