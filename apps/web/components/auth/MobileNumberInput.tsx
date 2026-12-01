'use client';

import React from 'react';
import { Phone, X } from 'lucide-react';

interface MobileNumberInputProps {
  id?: string;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
  placeholder?: string;
  error?: boolean;
  autoFocus?: boolean;
}

export function MobileNumberInput({
  id = 'mobile-number',
  value,
  onChange,
  disabled = false,
  placeholder = '98765 43210',
  error = false,
  autoFocus = false,
}: MobileNumberInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Keep only numbers and sanitize prefix +91 / 0 if pasted
    let raw = e.target.value.replace(/[^0-9]/g, '');
    if (raw.length === 12 && raw.startsWith('91')) {
      raw = raw.slice(2);
    } else if (raw.length === 11 && raw.startsWith('0')) {
      raw = raw.slice(1);
    }
    const clean = raw.slice(0, 10);
    onChange(clean);
  };

  const handleClear = () => {
    onChange('');
    document.getElementById(id)?.focus();
  };

  return (
    <div
      className={`flex items-center rounded-xl border bg-white overflow-hidden transition-all duration-150 ${
        error
          ? 'border-[#EF4444] ring-2 ring-[#EF4444]/15'
          : 'border-[#E2E8F0] focus-within:border-[#1F4B99] focus-within:ring-2 focus-within:ring-[#1F4B99]/15'
      } ${disabled ? 'bg-slate-50 opacity-60 cursor-not-allowed' : ''}`}
    >
      {/* Country Prefix Pill */}
      <div className="flex items-center gap-1.5 px-3 py-2.5 bg-slate-50 border-r border-[#E2E8F0] text-xs font-bold text-[#0F172A] shrink-0 select-none">
        <span className="text-base leading-none">🇮🇳</span>
        <span>+91</span>
      </div>

      {/* Input */}
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        disabled={disabled}
        autoFocus={autoFocus}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        className="w-full px-3 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] placeholder-slate-400 bg-transparent focus:outline-hidden"
      />

      {/* Clear Button */}
      {value && !disabled && (
        <button
          type="button"
          onClick={handleClear}
          className="p-1.5 mr-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          aria-label="Clear mobile number"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
