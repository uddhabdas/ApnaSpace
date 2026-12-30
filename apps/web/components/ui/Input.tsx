import React from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, id, className, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
    return (
      <div className="space-y-1.5 w-full">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-semibold text-ink">
            {label}
            {props.required && <span className="text-status-overdue ml-0.5">*</span>}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'w-full h-11 px-3.5 rounded-xl border border-surface-border bg-white text-xs sm:text-sm text-ink placeholder:text-ink-light transition-colors focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:bg-surface-soft/50 disabled:text-ink-light',
            error && 'border-status-overdue focus:border-status-overdue focus:ring-red-500/15',
            className,
          )}
          {...props}
        />
        {error ? (
          <p className="text-[11px] font-medium text-status-overdue">{error}</p>
        ) : helperText ? (
          <p className="text-[11px] text-ink-muted">{helperText}</p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = 'Input';
