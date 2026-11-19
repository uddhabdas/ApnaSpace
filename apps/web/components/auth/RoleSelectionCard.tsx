import React from 'react';
import {
  Building2,
  Home,
  Users,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';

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
    path: string;
    badge: string;
  }
> = {
  RESIDENT: {
    title: 'Resident Portal',
    description: 'Pay rent online, view digital rent receipts, verify KYC, and track maintenance issues.',
    icon: Users,
    path: '/resident',
    badge: 'Self-Service',
  },
  PG_OWNER: {
    title: 'PG Owner Portal',
    description: 'Manage property portfolio, monitor revenue payouts, occupancy rates, and tenant agreements.',
    icon: Building2,
    path: '/owner',
    badge: 'Operator Admin',
  },
  PG_MANAGER: {
    title: 'PG Manager Portal',
    description: 'Handle daily check-ins, bed allocations, resident meal mess, and maintenance tickets.',
    icon: Home,
    path: '/manager',
    badge: 'Property Staff',
  },
  PLATFORM_SUPER_ADMIN: {
    title: 'Platform Super Admin',
    description: 'Central control for multi-tenant accounts, subscriptions, system audit logs, and global billing.',
    icon: ShieldCheck,
    path: '/admin',
    badge: 'Platform Root',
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
      className={`w-full p-4 rounded-2xl border text-left transition-all duration-150 flex items-center justify-between group ${
        selected
          ? 'border-[#1F4B99] bg-[#EEF4FF] ring-2 ring-[#1F4B99]/20 shadow-sm'
          : 'border-[#E2E8F0] bg-white hover:border-[#1F4B99]/50 hover:bg-slate-50/80 shadow-xs'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
            selected
              ? 'bg-[#1F4B99] text-white shadow-xs'
              : 'bg-blue-50 text-[#1F4B99] group-hover:bg-[#1F4B99] group-hover:text-white'
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <h4 className="font-bold text-xs sm:text-sm text-[#0F172A]">{meta.title}</h4>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
              {meta.badge}
            </span>
          </div>
          <p className="text-[11px] text-[#64748B] leading-relaxed max-w-sm">
            {meta.description}
          </p>
        </div>
      </div>

      <ChevronRight
        className={`w-4 h-4 shrink-0 transition-transform ${
          selected
            ? 'text-[#1F4B99] translate-x-0.5'
            : 'text-slate-400 group-hover:text-[#1F4B99] group-hover:translate-x-0.5'
        }`}
      />
    </button>
  );
}
