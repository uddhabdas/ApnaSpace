'use client';

import React from 'react';
import { Loader2, ArrowRight } from 'lucide-react';

interface AuthSubmitButtonProps {
  label: string;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export function AuthSubmitButton({
  label,
  loading = false,
  disabled = false,
  icon,
  className = '',
  onClick,
}: AuthSubmitButtonProps) {
  return (
    <button
      type={onClick ? 'button' : 'submit'}
      onClick={onClick}
      disabled={disabled || loading}
      className={`w-full py-3 px-4 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-900/15 flex items-center justify-center gap-2 transition-all duration-150 focus:outline-hidden focus:ring-3 focus:ring-[#1F4B99]/30 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      {loading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>Processing...</span>
        </>
      ) : (
        <>
          <span>{label}</span>
          {icon || <ArrowRight className="w-4 h-4 shrink-0" />}
        </>
      )}
    </button>
  );
}
