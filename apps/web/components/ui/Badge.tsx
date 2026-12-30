import React from 'react';
import { cn } from '@/lib/cn';

export type BadgeVariant =
  | 'neutral'
  | 'brand'
  | 'success'
  | 'info'
  | 'warning'
  | 'danger'
  | 'notice';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-[#EEF0F3] text-[#566174] border-[#101B35]/10',
  brand: 'bg-[#EDF3FF] text-[#1D4ED8] border-[#1D4ED8]/15',
  success: 'bg-[#E7F4EE] text-[#087A55] border-[#087A55]/15',
  info: 'bg-[#EDF3FF] text-[#1D4ED8] border-[#1D4ED8]/15',
  warning: 'bg-[#FFF4E0] text-[#8A4B00] border-[#8A4B00]/15',
  danger: 'bg-[#FDECEC] text-[#B42318] border-[#B42318]/15',
  notice: 'bg-[#FFF4E0] text-[#8A4B00] border-[#8A4B00]/15',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
}

const DOT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-[#64748B]',
  brand: 'bg-brand',
  success: 'bg-status-available',
  info: 'bg-status-occupied',
  warning: 'bg-status-maintenance',
  danger: 'bg-status-overdue',
  notice: 'bg-[#F97316]',
};

export function Badge({
  variant = 'neutral',
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-4 whitespace-nowrap',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', DOT_CLASSES[variant])} />}
      {children}
    </span>
  );
}
