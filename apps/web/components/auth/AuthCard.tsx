import React from 'react';

interface AuthCardProps {
  children: React.ReactNode;
  className?: string;
}

export function AuthCard({ children, className = '' }: AuthCardProps) {
  return (
    <div
      className={`bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 shadow-sm transition-all duration-200 ${className}`}
    >
      {children}
    </div>
  );
}
