import React from 'react';
import { AlertCircle, X } from 'lucide-react';

interface AuthErrorMessageProps {
  message: string | null;
  onDismiss?: () => void;
  className?: string;
}

export function AuthErrorMessage({
  message,
  onDismiss,
  className = '',
}: AuthErrorMessageProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={`p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-status-overdue text-xs font-semibold flex items-start gap-2.5 animate-fadeIn ${className}`}
    >
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
      <div className="flex-1 leading-relaxed">{message}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-rose-400 hover:text-rose-600 transition"
          aria-label="Dismiss error"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
