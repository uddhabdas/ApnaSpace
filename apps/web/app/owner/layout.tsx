'use client';

import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  Bed,
  Users,
  Receipt,
  CreditCard,
  LogOut,
  Bell,
  BarChart3,
  LineChart,
  Globe,
  Settings,
  ShieldCheck,
  Wallet,
  Wrench,
  UserCog,
  Search,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PortalAuthGuard } from '@/components/auth/PortalAuthGuard';
import {
  PortalShell,
  type PortalNavItem,
  type PortalNavSection,
} from '@/components/layout/PortalShell';
import {
  PropertySwitcher,
  type PropertyOption,
} from '@/components/owner/PropertySwitcher';

const navSections: PortalNavSection[] = [
  {
    title: 'Operations',
    items: [
      { href: '/owner', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/owner/properties', label: 'Properties', icon: Building2 },
      { href: '/owner/rooms', label: 'Rooms & Beds', icon: Bed },
      { href: '/owner/occupancy', label: 'Occupancy', icon: BarChart3, badge: 'Live' },
      { href: '/owner/analytics', label: 'Analytics', icon: LineChart },
      { href: '/owner/operations', label: 'Operations', icon: Wrench },
    ],
  },
  {
    title: 'Residents & Stays',
    items: [
      { href: '/owner/residents', label: 'Residents', icon: Users },
      { href: '/owner/rent-plans', label: 'Rent Plans', icon: Receipt },
      { href: '/owner/checkouts', label: 'Check-outs', icon: LogOut },
    ],
  },
  {
    title: 'Finance',
    items: [
      { href: '/owner/invoices', label: 'Invoices & Billing', icon: CreditCard },
      { href: '/owner/payments', label: 'Payment Collections', icon: Wallet },
    ],
  },
  {
    title: 'Management',
    items: [
      { href: '/owner/notifications', label: 'Notifications', icon: Bell },
      { href: '/owner/public-profile', label: 'Public Profile', icon: Globe },
      { href: '/owner/staff', label: 'Staff', icon: UserCog },
      { href: '/owner/billing', label: 'Subscription', icon: ShieldCheck },
      { href: '/owner/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const mobileBottomNav: PortalNavItem[] = [
  { href: '/owner', label: 'Home', icon: LayoutDashboard },
  { href: '/owner/properties', label: 'Properties', icon: Building2 },
  { href: '/owner/occupancy', label: 'Occupancy', icon: Bed },
  { href: '/owner/residents', label: 'Residents', icon: Users },
];

type OwnerUser = {
  id?: string;
  email?: string;
  mobile?: string;
  name?: string;
  fullName?: string;
};

export default function OwnerLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<OwnerUser | null>(null);
  const [propertyName, setPropertyName] = useState<string>('All Properties');
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('all');
  const [globalSearch, setGlobalSearch] = useState('');

  const loadOwnerState = async () => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('apnaspace_access_token');
    const storedUser = localStorage.getItem('apnaspace_user');

    if (!token) {
      setUser(null);
      setPropertyName('All Properties');
      return;
    }

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        setUser(null);
      }
    }

    try {
      const res = await apiFetch<PropertyOption[]>('/properties?limit=50', {
        token,
        redirectOn401: false,
      });
      if (res.success && res.data && res.data.length > 0) {
        setProperties(res.data);
        if ((res.data[0] as any).tenantId && !localStorage.getItem('apnaspace_active_tenant_id')) {
          localStorage.setItem('apnaspace_active_tenant_id', (res.data[0] as any).tenantId);
        }
        const storedPropId = localStorage.getItem('apnaspace_active_property_id');
        if (storedPropId && storedPropId !== 'all') {
          const match = res.data.find((p) => p.id === storedPropId);
          if (match) {
            setSelectedPropertyId(match.id);
            setPropertyName(match.name);
          } else {
            setSelectedPropertyId('all');
            setPropertyName('All Properties');
          }
        } else {
          setSelectedPropertyId('all');
          setPropertyName('All Properties');
        }
      }
    } catch {
      // non-blocking
    }
  };

  useEffect(() => {
    void loadOwnerState();
    const handleAuthChange = () => void loadOwnerState();
    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('apnaspace_auth_change', handleAuthChange);
    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('apnaspace_auth_change', handleAuthChange);
    };
  }, []);

  const handleSelectProperty = (propId: string, propName: string) => {
    setSelectedPropertyId(propId);
    setPropertyName(propName);
    if (typeof window !== 'undefined') {
      localStorage.setItem('apnaspace_active_property_id', propId);
      window.dispatchEvent(
        new CustomEvent('apnaspace_property_change', {
          detail: { id: propId, name: propName },
        }),
      );
    }
  };

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalSearch.trim();
    if (!q) return;
    router.push(`/owner/residents?search=${encodeURIComponent(q)}`);
  };

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('apnaspace_access_token');
      localStorage.removeItem('apnaspace_refresh_token');
      localStorage.removeItem('apnaspace_user');
      localStorage.removeItem('apnaspace_roles');
      localStorage.removeItem('apnaspace_active_property_id');
      try {
        document.cookie = 'apnaspace_access_token=; path=/; max-age=0';
      } catch {}
      window.dispatchEvent(new Event('apnaspace_auth_change'));
      setUser(null);
      setPropertyName('All Properties');
      window.location.href = '/login?role=owner';
    }
  };

  const ownerDisplayName =
    user?.fullName || user?.name || user?.email?.split('@')[0] || user?.mobile || 'PG Owner';

  return (
    <PortalAuthGuard
      portal="owner"
      portalName="PG Owner Portal"
      allowedRoles={['PG_OWNER', 'PLATFORM_SUPER_ADMIN']}
      fallbackLoginUrl="/login?role=owner"
    >
      <PortalShell
        theme="owner"
        portalBadge="Owner"
        homeHref="/owner"
        sections={navSections}
        userLabel={ownerDisplayName}
        userSubLabel={user?.email || user?.mobile}
        notificationsHref="/owner/notifications"
        helpHref="/owner/operations"
        settingsHref="/owner/settings"
        mobileBottomNav={mobileBottomNav}
        headerLeft={
          <div className="flex items-center gap-3 w-full max-w-2xl">
            <PropertySwitcher
              properties={properties}
              selectedPropertyId={selectedPropertyId}
              propertyName={propertyName}
              onSelect={handleSelectProperty}
            />
            <form onSubmit={handleGlobalSearchSubmit} className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-ink-light absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search residents, rooms..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-surface-border bg-surface text-xs text-ink placeholder:text-ink-light focus:bg-white focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 transition-colors"
              />
            </form>
          </div>
        }
        headerActions={
          <div className="md:hidden">
            <PropertySwitcher
              properties={properties}
              selectedPropertyId={selectedPropertyId}
              propertyName={propertyName}
              onSelect={handleSelectProperty}
            />
          </div>
        }
        onLogout={handleLogout}
      >
        {children}
      </PortalShell>
    </PortalAuthGuard>
  );
}
