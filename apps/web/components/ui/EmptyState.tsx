import React from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/cn';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed border-slate-300/90 bg-gradient-to-b from-white to-slate-50/70 shadow-subtle',
        className,
      )}
    >
      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-50 to-brand-100/70 text-brand border border-brand-100/80 shadow-subtle flex items-center justify-center mb-3.5">
        {icon || <Inbox className="w-5 h-5" />}
      </div>
      <h3 className="text-sm font-bold text-ink">{title}</h3>
      {description && <p className="text-xs text-ink-muted mt-1 max-w-sm leading-relaxed">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
