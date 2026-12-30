import React from 'react';
import { CheckCircle2, X } from 'lucide-react';

interface AuthSuccessMessageProps {
  message: string | null;
  onDismiss?: () => void;
  className?: string;
}

export function AuthSuccessMessage({
  message,
  onDismiss,
  className = '',
}: AuthSuccessMessageProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      className={`p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-status-available text-xs font-semibold flex items-start gap-2.5 animate-fadeIn ${className}`}
    >
      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
      <div className="flex-1 leading-relaxed text-emerald-800">{message}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-emerald-500 hover:text-emerald-700 transition"
          aria-label="Dismiss message"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
