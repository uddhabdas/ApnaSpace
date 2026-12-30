'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  side?: 'left' | 'right' | 'bottom';
  children: React.ReactNode;
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  side = 'right',
  children,
}: DrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const panelClasses =
    side === 'left'
      ? 'inset-y-0 left-0 w-72 max-w-[85vw] border-r'
      : side === 'bottom'
        ? 'inset-x-0 bottom-0 max-h-[85vh] rounded-t-2xl border-t'
        : 'inset-y-0 right-0 w-96 max-w-[92vw] border-l';

  return (
    <div className="fixed inset-0 z-50">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'fixed bg-white border-surface-border shadow-float flex flex-col overflow-hidden',
          panelClasses,
        )}
      >
        {(title || subtitle) && (
          <div className="flex items-start justify-between gap-3 px-4 py-3.5 border-b border-surface-border">
            <div className="min-w-0">
              {title && <h3 className="text-sm font-bold text-ink truncate">{title}</h3>}
              {subtitle && <p className="text-xs text-ink-muted mt-0.5 truncate">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}
