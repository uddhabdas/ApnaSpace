'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  Home,
  Users,
  CreditCard,
  Banknote,
  Percent,
  LineChart,
  LifeBuoy,
  FileText,
  History,
  Settings,
  ShieldCheck,
  MapPin,
} from 'lucide-react';
import { PortalAuthGuard } from '@/components/auth/PortalAuthGuard';
import { PortalShell, type PortalNavSection } from '@/components/layout/PortalShell';

const adminSections: PortalNavSection[] = [
  {
    title: 'Overview & Fleet',
    items: [
      { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/admin/pgs', label: 'Tenants / Operators', icon: Building2 },
      { href: '/admin/properties', label: 'Properties', icon: Home },
      { href: '/admin/users', label: 'Users', icon: Users },
    ],
  },
  {
    title: 'SaaS & Revenue',
    items: [
      { href: '/admin/subscriptions', label: 'Subscriptions', icon: CreditCard },
      { href: '/admin/revenue', label: 'Payments & Revenue', icon: Banknote },
      { href: '/admin/payouts', label: 'Payouts & Commissions', icon: Percent },
      { href: '/admin/analytics', label: 'Platform Analytics', icon: LineChart, badge: 'Marts' },
    ],
  },
  {
    title: 'Operations & Governance',
    items: [
      { href: '/admin/support', label: 'Support & Tickets', icon: LifeBuoy },
      { href: '/admin/cities', label: 'Cities catalog', icon: MapPin },
      { href: '/admin/plans', label: 'Plans & Content', icon: FileText },
      { href: '/admin/activity', label: 'Audit Logs', icon: History },
      { href: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<{
    email?: string;
    fullName?: string;
  } | null>(null);

  useEffect(() => {
    const syncUser = () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') : null;
        const stored = typeof window !== 'undefined' ? localStorage.getItem('apnaspace_user') : null;
        if (token && stored) {
          setUser(JSON.parse(stored));
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      }
    };

    syncUser();
    window.addEventListener('storage', syncUser);
    window.addEventListener('apnaspace_auth_change', syncUser);
    return () => {
      window.removeEventListener('storage', syncUser);
      window.removeEventListener('apnaspace_auth_change', syncUser);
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
      setUser(null);
      window.dispatchEvent(new Event('apnaspace_auth_change'));
      window.location.href = '/login';
    }
  };

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  return (
    <PortalAuthGuard
      portal="admin"
      portalName="Super Admin Portal"
      allowedRoles={['PLATFORM_SUPER_ADMIN']}
      fallbackLoginUrl="/login"
    >
      <PortalShell
        theme="admin"
        portalBadge="Super Admin"
        homeHref="/admin"
        sections={adminSections}
        userLabel={user?.fullName || 'Platform Admin'}
        userSubLabel={user?.email}
        headerActions={
          <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70 text-[11px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Platform Scope</span>
          </div>
        }
        onLogout={handleLogout}
      >
        {children}
      </PortalShell>
    </PortalAuthGuard>
  );
}
