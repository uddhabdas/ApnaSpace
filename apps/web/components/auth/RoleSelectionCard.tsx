import React from 'react';
import { Building2, Home, Users, ShieldCheck, ChevronRight } from 'lucide-react';

export type PortalRole = 'RESIDENT' | 'PG_OWNER' | 'PG_MANAGER' | 'PLATFORM_SUPER_ADMIN';

interface RoleSelectionCardProps {
  role: PortalRole;
  onClick: () => void;
  selected?: boolean;
  disabled?: boolean;
}

const ROLE_META: Record<
  PortalRole,
  {
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  RESIDENT: {
    title: 'Resident',
    description: 'Rent, receipts, KYC, and maintenance for your current stay.',
    icon: Users,
  },
  PG_OWNER: {
    title: 'Owner',
    description: 'Properties, occupancy, billing, and staff access.',
    icon: Building2,
  },
  PG_MANAGER: {
    title: 'Manager',
    description: 'Day-to-day check-ins, beds, mess, and tickets.',
    icon: Home,
  },
  PLATFORM_SUPER_ADMIN: {
    title: 'Platform admin',
    description: 'Operator onboarding, plans, and platform settings.',
    icon: ShieldCheck,
  },
};

export function RoleSelectionCard({
  role,
  onClick,
  selected = false,
  disabled = false,
}: RoleSelectionCardProps) {
  const meta = ROLE_META[role];
  if (!meta) return null;
  const Icon = meta.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition ${
        selected
          ? 'border-brand bg-brand-50'
          : 'border-slate-200 bg-white hover:border-slate-300'
      } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            selected ? 'bg-brand text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-ink">{meta.title}</h4>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{meta.description}</p>
        </div>
      </div>
      <ChevronRight className={`h-4 w-4 shrink-0 ${selected ? 'text-brand' : 'text-slate-400'}`} />
    </button>
  );
}