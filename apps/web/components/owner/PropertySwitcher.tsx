'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Building2, Check, ChevronDown } from 'lucide-react';

export type PropertyOption = {
  id: string;
  name: string;
  city?: string;
  address?: string;
};

interface PropertySwitcherProps {
  properties: PropertyOption[];
  selectedPropertyId: string;
  propertyName: string;
  onSelect: (id: string, name: string) => void;
}

export function PropertySwitcher({
  properties,
  selectedPropertyId,
  propertyName,
  onSelect,
}: PropertySwitcherProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-surface hover:bg-slate-100 text-xs font-semibold text-ink border border-surface-border transition-colors"
      >
        <Building2 className="w-3.5 h-3.5 text-brand shrink-0" />
        <span className="max-w-[110px] sm:max-w-[150px] truncate">{propertyName}</span>
        <ChevronDown className="w-3.5 h-3.5 text-ink-light shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 md:right-0 md:left-auto mt-2 w-64 rounded-2xl bg-white border border-surface-border shadow-float py-1.5 z-50 max-h-80 overflow-y-auto">
          <button
            type="button"
            onClick={() => {
              onSelect('all', 'All Properties');
              setOpen(false);
            }}
            className="w-full px-3.5 py-2 text-left text-xs flex items-center justify-between hover:bg-surface"
          >
            <span className="font-semibold text-ink">All Properties</span>
            {selectedPropertyId === 'all' && <Check className="w-3.5 h-3.5 text-brand" />}
          </button>
          {properties.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onSelect(p.id, p.name);
                setOpen(false);
              }}
              className="w-full px-3.5 py-2 text-left text-xs flex items-center justify-between hover:bg-surface"
            >
              <div className="min-w-0">
                <div className="font-medium text-ink truncate">{p.name}</div>
                {p.city && <div className="text-[10px] text-ink-light truncate">{p.city}</div>}
              </div>
              {selectedPropertyId === p.id && <Check className="w-3.5 h-3.5 text-brand shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
