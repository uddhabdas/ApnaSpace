import React from 'react';

interface AuthCardProps {
  children: React.ReactNode;
  className?: string;
}

export function AuthCard({ children, className = '' }: AuthCardProps) {
  return (
    <div
      className={`bg-white border border-surface-border rounded-2xl p-6 sm:p-8 shadow-card transition-all duration-150 ${className}`}
    >
      {children}
    </div>
  );
}
