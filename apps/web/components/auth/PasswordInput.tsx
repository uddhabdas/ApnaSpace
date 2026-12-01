'use client';

import React, { useState } from 'react';
import { Lock, Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps {
  id?: string;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
  placeholder?: string;
  error?: boolean;
  autoComplete?: string;
}

export function PasswordInput({
  id = 'password',
  value,
  onChange,
  disabled = false,
  placeholder = '••••••••',
  error = false,
  autoComplete = 'current-password',
}: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div
      className={`relative flex items-center rounded-xl border bg-white overflow-hidden transition-all duration-150 ${
        error
          ? 'border-[#EF4444] ring-2 ring-[#EF4444]/15'
          : 'border-[#E2E8F0] focus-within:border-[#1F4B99] focus-within:ring-2 focus-within:ring-[#1F4B99]/15'
      } ${disabled ? 'bg-slate-50 opacity-60 cursor-not-allowed' : ''}`}
    >
      <div className="pl-3.5 text-slate-400 shrink-0">
        <Lock className="w-4 h-4" />
      </div>

      <input
        id={id}
        type={showPassword ? 'text' : 'password'}
        autoComplete={autoComplete}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] placeholder-slate-400 bg-transparent focus:outline-hidden"
      />

      <button
        type="button"
        onClick={() => setShowPassword(!showPassword)}
        disabled={disabled}
        className="px-3 py-2 text-slate-400 hover:text-slate-600 transition"
        aria-label={showPassword ? 'Hide password' : 'Show password'}
      >
        {showPassword ? (
          <EyeOff className="w-4 h-4" />
        ) : (
          <Eye className="w-4 h-4" />
        )}
      </button>
    </div>
  );
}
