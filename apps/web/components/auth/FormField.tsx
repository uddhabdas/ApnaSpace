import React from 'react';

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string | null;
  helperText?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  id,
  label,
  required = false,
  error = null,
  helperText,
  children,
  className = '',
}: FormFieldProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between">
        <label
          htmlFor={id}
          className="block text-xs font-bold text-ink tracking-tight"
        >
          {label}
          {required && <span className="text-status-overdue ml-1">*</span>}
        </label>
      </div>

      {children}

      {error ? (
        <p id={`${id}-error`} className="text-[11px] font-semibold text-status-overdue animate-fadeIn">
          {error}
        </p>
      ) : helperText ? (
        <p id={`${id}-helper`} className="text-[11px] text-ink-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
