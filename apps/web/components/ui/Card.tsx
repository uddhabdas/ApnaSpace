import React from 'react';
import { cn } from '@/lib/cn';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
  variant?: 'default' | 'elevated' | 'glass';
}

const PADDING_CLASSES = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

const VARIANT_CLASSES = {
  default: 'bg-white border border-surface-border shadow-card',
  elevated: 'bg-white border border-surface-border shadow-card-hover',
  glass: 'bg-[#FAF8F4]/90 backdrop-blur-md border border-[#101B35]/10 shadow-card',
};

export function Card({
  padding = 'md',
  hover = false,
  variant = 'default',
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl transition-all duration-150',
        VARIANT_CLASSES[variant],
        hover && 'hover:shadow-card-hover hover:border-navy/20',
        PADDING_CLASSES[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-start justify-between gap-3 mb-4', className)}>
      <div className="min-w-0">
        <h3 className="text-sm sm:text-base font-bold text-ink tracking-tight truncate">
          {title}
        </h3>
        {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
