import React from 'react';

interface AuthCardProps {
  children: React.ReactNode;
  className?: string;
}

export function AuthCard({ children, className = '' }: AuthCardProps) {
  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white p-6 shadow-subtle sm:p-7 ${className}`}
    >
      {children}
    </div>
  );
}