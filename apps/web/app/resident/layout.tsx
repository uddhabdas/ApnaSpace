'use client';

import React, { useEffect, useState } from 'react';
import {
  Home,
  Bed,
  Receipt,
  Wrench,
  ShieldCheck,
  Bell,
  DoorOpen,
  Users,
  User,
  LifeBuoy,
  Building2,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PortalAuthGuard } from '@/components/auth/PortalAuthGuard';
import { PortalShell, type PortalNavItem, type PortalNavSection } from '@/components/layout/PortalShell';

type ResidentInfo = {
  id: string;
  lifecycleStatus: string;
  expectedCheckIn: string | null;
  profile?: {
    fullName: string | null;
    gender: string | null;
  } | null;
  stays?: Array<{
    property?: { name: string } | null;
    bed?: {
      label: string;
      room?: { number: string; floor?: { number: number } } | null;
    } | null;
  }>;
};

const residentSections: PortalNavSection[] = [
  {
    title: 'My Stay',
    items: [
      { href: '/resident', label: 'Dashboard', icon: Home },
      { href: '/resident/stay', label: 'My Stay', icon: Bed },
      { href: '/resident/invoices', label: 'Invoices & Rent', icon: Receipt },
      { href: '/resident/kyc', label: 'KYC & Verification', icon: ShieldCheck },
    ],
  },
  {
    title: 'Services & Requests',
    items: [
      { href: '/resident/maintenance', label: 'Maintenance', icon: Wrench },
      { href: '/resident/notices', label: 'Notices', icon: Bell },
      { href: '/resident/checkout', label: 'Move-Out', icon: DoorOpen },
      { href: '/resident/community', label: 'Community', icon: Users },
    ],
  },
  {
    title: 'Account',
    items: [
      { href: '/resident/profile', label: 'Profile & Settings', icon: User },
      { href: '/resident/support', label: 'Help & Support', icon: LifeBuoy },
    ],
  },
];

const residentMobileNav: PortalNavItem[] = [
  { href: '/resident', label: 'Home', icon: Home },
  { href: '/resident/stay', label: 'My Stay', icon: Bed },
  { href: '/resident/invoices', label: 'Rent', icon: Receipt },
  { href: '/resident/maintenance', label: 'Support', icon: Wrench },
];

export default function ResidentLayout({ children }: { children: React.ReactNode }) {
  const [resident, setResident] = useState<ResidentInfo | null>(null);

  const loadMe = async () => {
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('apnaspace_access_token') || undefined
        : undefined;

    if (!token) {
      setResident(null);
      return;
    }

    try {
      const res = await apiFetch<ResidentInfo>('/residents/me', {
        token,
        redirectOn401: false,
      });
      if (res.success && res.data) {
        setResident(res.data);
      } else {
        setResident(null);
      }
    } catch {
      setResident(null);
    }
  };

  useEffect(() => {
    void loadMe();
    const handleAuthChange = () => void loadMe();
    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('apnaspace_auth_change', handleAuthChange);
    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('apnaspace_auth_change', handleAuthChange);
    };
  }, []);

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('apnaspace_access_token');
      localStorage.removeItem('apnaspace_refresh_token');
      localStorage.removeItem('apnaspace_user');
      localStorage.removeItem('apnaspace_roles');
      try {
        document.cookie = 'apnaspace_access_token=; path=/; max-age=0';
      } catch {}
      window.dispatchEvent(new Event('apnaspace_auth_change'));
      setResident(null);
      window.location.href = '/login?role=resident';
    }
  };

  const residentName = resident?.profile?.fullName || 'Resident';
  const propertyName = resident?.stays?.[0]?.property?.name;
  const roomInfo = resident?.stays?.[0]?.bed?.room
    ? `Room ${resident.stays[0].bed.room.number} • Bed ${resident.stays[0].bed?.label || '1'}`
    : undefined;

  return (
    <PortalAuthGuard
      portal="resident"
      portalName="Resident Portal"
      allowedRoles={['RESIDENT', 'PLATFORM_SUPER_ADMIN']}
      fallbackLoginUrl="/login?role=resident"
    >
      <PortalShell
        theme="resident"
        portalBadge="Resident"
        homeHref="/resident"
        sections={residentSections}
        mobileBottomNav={residentMobileNav}
        userLabel={residentName}
        userSubLabel={roomInfo || resident?.lifecycleStatus}
        headerActions={
          propertyName ? (
            <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/70 text-xs font-semibold">
              <Building2 className="w-3.5 h-3.5" />
              <span className="truncate max-w-[160px]">{propertyName}</span>
            </div>
          ) : null
        }
        onLogout={handleLogout}
      >
        {children}
      </PortalShell>
    </PortalAuthGuard>
  );
}
