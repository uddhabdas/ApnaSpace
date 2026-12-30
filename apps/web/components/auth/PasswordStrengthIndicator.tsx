import React from 'react';
import { Check, X } from 'lucide-react';

interface PasswordStrengthIndicatorProps {
  password: string;
}

export function PasswordStrengthIndicator({ password }: PasswordStrengthIndicatorProps) {
  const hasMinLength = password.length >= 8;
  const hasNumber = /[0-9]/.test(password);
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasSpecial = /[^a-zA-Z0-9]/.test(password);

  const score = [hasMinLength, hasNumber, hasLetter, hasSpecial].filter(Boolean).length;

  const getStrengthText = () => {
    if (!password) return '';
    if (score <= 1) return 'Weak';
    if (score === 2 || score === 3) return 'Moderate';
    return 'Strong';
  };

  const getStrengthColor = () => {
    if (score <= 1) return 'bg-status-overdue';
    if (score === 2 || score === 3) return 'bg-status-maintenance';
    return 'bg-status-available';
  };

  if (!password) return null;

  return (
    <div className="space-y-2 pt-1 animate-fadeIn">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-ink-muted">Password Strength</span>
        <span
          className={
            score <= 1
              ? 'text-status-overdue'
              : score <= 3
              ? 'text-status-maintenance'
              : 'text-status-available'
          }
        >
          {getStrengthText()}
        </span>
      </div>

      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-1">
        <div
          className={`h-full transition-all duration-300 rounded-full ${
            score >= 1 ? getStrengthColor() : 'bg-transparent'
          } ${score >= 1 ? 'w-1/4' : 'w-0'}`}
        />
        <div
          className={`h-full transition-all duration-300 rounded-full ${
            score >= 2 ? getStrengthColor() : 'bg-transparent'
          } ${score >= 2 ? 'w-1/4' : 'w-0'}`}
        />
        <div
          className={`h-full transition-all duration-300 rounded-full ${
            score >= 3 ? getStrengthColor() : 'bg-transparent'
          } ${score >= 3 ? 'w-1/4' : 'w-0'}`}
        />
        <div
          className={`h-full transition-all duration-300 rounded-full ${
            score >= 4 ? getStrengthColor() : 'bg-transparent'
          } ${score >= 4 ? 'w-1/4' : 'w-0'}`}
        />
      </div>

      <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-500 pt-1">
        <div className={`flex items-center gap-1 ${hasMinLength ? 'text-emerald-700' : ''}`}>
          {hasMinLength ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3" />}
          <span>8+ characters</span>
        </div>
        <div className={`flex items-center gap-1 ${hasNumber ? 'text-emerald-700' : ''}`}>
          {hasNumber ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3" />}
          <span>Contains number</span>
        </div>
      </div>
    </div>
  );
}
