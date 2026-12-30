import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

type StatTone = 'brand' | 'info' | 'success' | 'warning' | 'danger';

const TONE_CLASSES: Record<StatTone, { iconBg: string; iconText: string }> = {
  brand: { iconBg: 'bg-[#EDF3FF]', iconText: 'text-[#2563EB]' },
  info: { iconBg: 'bg-[#EDF3FF]', iconText: 'text-[#1D4ED8]' },
  success: { iconBg: 'bg-[#E7F4EE]', iconText: 'text-[#087A55]' },
  warning: { iconBg: 'bg-[#FFF4E0]', iconText: 'text-[#8A4B00]' },
  danger: { iconBg: 'bg-[#FDECEC]', iconText: 'text-[#B42318]' },
};

interface DashboardStatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: LucideIcon;
  tone?: StatTone;
  href?: string;
  className?: string;
}

export function DashboardStatCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'brand',
  href,
  className,
}: DashboardStatCardProps) {
  const colors = TONE_CLASSES[tone];

  const content = (
    <div
      className={cn(
        'group bg-white rounded-2xl border border-surface-border p-4 sm:p-5 shadow-card transition-all duration-150',
        href && 'hover:shadow-card-hover hover:border-brand/50 hover:bg-[#EDF3FF]/30 cursor-pointer',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-ink-muted truncate">{label}</p>
          <p className="mt-1.5 text-2xl sm:text-[28px] font-semibold text-ink tracking-[-0.04em] tabular-nums truncate">
            {value}
          </p>
          {subtext && (
            <p className="mt-1 text-[11px] text-ink-light truncate flex items-center gap-1">
              <span className="truncate">{subtext}</span>
              {href && (
                <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 text-brand" />
              )}
            </p>
          )}
        </div>
        <div
          className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
            colors.iconBg,
            colors.iconText,
          )}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }
  return content;
}
