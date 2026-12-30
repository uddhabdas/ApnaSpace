'use client';

import { useEffect, useState } from 'react';
import {
  Building2,
  Home,
  Users,
  Bed,
  BarChart3,
  Layers,
  Receipt,
  Bell,
  DoorOpen,
} from 'lucide-react';
import { PortalAuthGuard } from '@/components/auth/PortalAuthGuard';
import { PortalShell, type PortalNavItem, type PortalNavSection } from '@/components/layout/PortalShell';

const managerSections: PortalNavSection[] = [
  {
    title: 'Desk & Operations',
    items: [
      { href: '/manager', label: 'Dashboard', icon: Home },
      { href: '/manager/residents', label: 'Residents', icon: Users },
      { href: '/manager/occupancy', label: 'Room Occupancy', icon: Bed, badge: 'Live' },
      { href: '/manager/checkouts', label: 'Checkouts', icon: DoorOpen },
    ],
  },
  {
    title: 'Property & Billing',
    items: [
      { href: '/manager/properties', label: 'Properties', icon: Building2 },
      { href: '/manager/rooms', label: 'Rooms & Beds', icon: Layers },
      { href: '/manager/invoices', label: 'Invoices & Reports', icon: Receipt },
      { href: '/manager/rent-plans', label: 'Rent Plans', icon: BarChart3 },
    ],
  },
  {
    title: 'Insights & Comms',
    items: [
      { href: '/owner/analytics', label: 'Analytics & Insights', icon: BarChart3, badge: 'Marts' },
      { href: '/manager/notifications', label: 'Notifications', icon: Bell },
    ],
  },
];

const managerMobileNav: PortalNavItem[] = [
  { href: '/manager', label: 'Home', icon: Home },
  { href: '/manager/residents', label: 'Residents', icon: Users },
  { href: '/manager/occupancy', label: 'Occupancy', icon: Bed },
  { href: '/manager/checkouts', label: 'Checkouts', icon: DoorOpen },
];

export default function ManagerLayout({ children }: { children: React.ReactNode }) {
  const [userLabel, setUserLabel] = useState<string>('PG Manager');
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('apnaspace_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        setUserLabel(parsed.fullName || parsed.name || parsed.email || 'PG Manager');
        setUserEmail(parsed.email || parsed.mobile);
      }
    } catch {
      // ignore invalid stored user
    }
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
      window.location.href = '/login?role=manager';
    }
  };

  return (
    <PortalAuthGuard
      portal="manager"
      portalName="PG Manager Portal"
      allowedRoles={['PG_MANAGER', 'PG_STAFF', 'PG_OWNER', 'PLATFORM_SUPER_ADMIN']}
      fallbackLoginUrl="/login?role=manager"
    >
      <PortalShell
        theme="manager"
        portalBadge="Manager"
        homeHref="/manager"
        sections={managerSections}
        mobileBottomNav={managerMobileNav}
        userLabel={userLabel}
        userSubLabel={userEmail}
        onLogout={handleLogout}
      >
        {children}
      </PortalShell>
    </PortalAuthGuard>
  );
}
