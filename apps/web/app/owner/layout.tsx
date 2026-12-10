'use client';

import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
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
  ChevronDown,
  Check,
  Wallet,
  Wrench,
  UtensilsCrossed,
  UserCheck,
  UsersRound,
  PieChart,
  UserPlus,
  FileSpreadsheet,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PortalAuthGuard } from '@/components/auth/PortalAuthGuard';
import { PortalShell, type PortalNavSection } from '@/components/layout/PortalShell';

const navSections: PortalNavSection[] = [
  {
    title: 'Operations',
    items: [
      { href: '/owner', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/owner/properties', label: 'Properties', icon: Building2 },
      { href: '/owner/rooms', label: 'Rooms & Beds', icon: Bed },
      { href: '/owner/occupancy', label: 'Occupancy Grid', icon: BarChart3, badge: 'Live' },
      { href: '/owner/analytics', label: 'Analytics & Insights', icon: LineChart, badge: 'Marts' },
    ],
  },
  {
    title: 'Residents & Stays',
    items: [
      { href: '/owner/residents', label: 'Residents', icon: Users },
      { href: '/owner/maintenance', label: 'Maintenance Desk', icon: Wrench },
      { href: '/owner/mess', label: 'Mess & Kitchen', icon: UtensilsCrossed },
      { href: '/owner/visitors', label: 'Visitors', icon: UserCheck },
      { href: '/owner/rent-plans', label: 'Rent Plans', icon: Receipt },
      { href: '/owner/checkouts', label: 'Check-outs', icon: LogOut },
    ],
  },
  {
    title: 'Finance & Invoicing',
    items: [
      { href: '/owner/invoices', label: 'Invoices & Billing', icon: CreditCard },
      { href: '/owner/payments', label: 'Payment Collections', icon: Wallet },
      { href: '/owner/property-pl', label: 'Property P&L', icon: PieChart },
      { href: '/owner/exports', label: 'GST / Tally exports', icon: FileSpreadsheet },
    ],
  },
  {
    title: 'Management & Platform',
    items: [
      { href: '/owner/notifications', label: 'Notifications', icon: Bell },
      { href: '/owner/leads', label: 'Leads & bookings', icon: UserPlus },
      { href: '/owner/public-profile', label: 'Public Profile', icon: Globe },
      { href: '/owner/billing', label: 'SaaS Subscription', icon: ShieldCheck, badge: 'Active' },
      { href: '/owner/staff', label: 'Staff', icon: UsersRound },
      { href: '/owner/settings', label: 'Settings', icon: Settings },
    ],
  },
];

type OwnerUser = {
  id?: string;
  email?: string;
  mobile?: string;
  name?: string;
  fullName?: string;
};

type PropertyOption = {
  id: string;
  name: string;
  city?: string;
  address?: string;
};

export default function OwnerLayout({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<OwnerUser | null>(null);
  const [propertyName, setPropertyName] = useState<string>('All Properties');
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('all');
  const [propertyDropdownOpen, setPropertyDropdownOpen] = useState(false);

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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPropertyDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSelectProperty = (propId: string, propName: string) => {
    setSelectedPropertyId(propId);
    setPropertyName(propName);
    setPropertyDropdownOpen(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('apnaspace_active_property_id', propId);
      window.dispatchEvent(
        new CustomEvent('apnaspace_property_change', {
          detail: { id: propId, name: propName },
        }),
      );
    }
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
        headerActions={
          <div className="relative">
            <button
              type="button"
              onClick={() => setPropertyDropdownOpen((o) => !o)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/80 hover:bg-slate-200/70 text-xs font-semibold text-slate-700 border border-slate-200/80 transition"
            >
              <Building2 className="w-3.5 h-3.5 text-[#1F4B99]" />
              <span className="max-w-[140px] truncate">{propertyName}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {propertyDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-slate-200 shadow-float py-1.5 z-50">
                <button
                  type="button"
                  onClick={() => handleSelectProperty('all', 'All Properties')}
                  className="w-full px-3.5 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-50"
                >
                  <span className="font-semibold text-slate-800">All Properties</span>
                  {selectedPropertyId === 'all' && <Check className="w-3.5 h-3.5 text-[#1F4B99]" />}
                </button>
                {properties.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProperty(p.id, p.name)}
                    className="w-full px-3.5 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-800 truncate">{p.name}</div>
                      {p.city && <div className="text-[10px] text-slate-400 truncate">{p.city}</div>}
                    </div>
                    {selectedPropertyId === p.id && <Check className="w-3.5 h-3.5 text-[#1F4B99] shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        }
        onLogout={handleLogout}
      >
        {children}
      </PortalShell>
    </PortalAuthGuard>
  );
}
