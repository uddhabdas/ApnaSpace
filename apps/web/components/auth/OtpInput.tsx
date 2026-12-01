'use client';

import React, { useRef, useEffect } from 'react';

interface OtpInputProps {
  length?: number;
  value: string[];
  onChange: (digits: string[]) => void;
  disabled?: boolean;
  hasError?: boolean;
  idPrefix?: string;
  autoFocus?: boolean;
}

export function OtpInput({
  length = 6,
  value,
  onChange,
  disabled = false,
  hasError = false,
  idPrefix = 'auth-otp',
  autoFocus = true,
}: OtpInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [autoFocus]);

  const handleChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.replace(/[^0-9]/g, '');
    if (!rawVal) {
      const nextOtp = [...value];
      nextOtp[index] = '';
      onChange(nextOtp);
      return;
    }

    const nextOtp = [...value];
    nextOtp[index] = rawVal.slice(-1);
    onChange(nextOtp);

    // Focus next box if entered
    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!value[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, length);
    if (!pasted) return;

    const nextOtp = [...value];
    for (let i = 0; i < length; i++) {
      nextOtp[i] = pasted[i] || '';
    }
    onChange(nextOtp);

    // Focus the box following the last pasted char or the last box
    const nextFocusIndex = Math.min(pasted.length, length - 1);
    inputRefs.current[nextFocusIndex]?.focus();
  };

  return (
    <div className="flex items-center justify-between gap-2 sm:gap-3">
      {Array.from({ length }).map((_, idx) => (
        <input
          key={idx}
          id={`${idPrefix}-${idx}`}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          disabled={disabled}
          value={value[idx] || ''}
          onChange={(e) => handleChange(idx, e)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          aria-label={`Digit ${idx + 1} of verification code`}
          className={`w-11 h-12 sm:w-12 sm:h-14 text-center font-extrabold text-base sm:text-xl rounded-xl border bg-white text-[#0F172A] transition-all duration-150 focus:outline-hidden ${
            hasError
              ? 'border-[#EF4444] ring-2 ring-[#EF4444]/20 bg-rose-50/20'
              : 'border-[#E2E8F0] focus:border-[#1F4B99] focus:ring-2 focus:ring-[#1F4B99]/20'
          } ${disabled ? 'bg-slate-100 opacity-60 cursor-not-allowed' : ''}`}
        />
      ))}
    </div>
  );
}
