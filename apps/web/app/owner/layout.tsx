'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
  Menu,
  X,
  Home,
  ChevronRight,
  ExternalLink,
  ChevronDown,
  Check,
  Wallet,
  Sparkles,
  User,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PortalAuthGuard } from '@/components/auth/PortalAuthGuard';
import { Logo } from '@/components/ui/Logo';

const navSections = [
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
      { href: '/owner/rent-plans', label: 'Rent Plans', icon: Receipt },
      { href: '/owner/checkouts', label: 'Check-outs', icon: LogOut },
    ],
  },
  {
    title: 'Finance & Invoicing',
    items: [
      { href: '/owner/invoices', label: 'Invoices & Billing', icon: CreditCard },
      { href: '/owner/payments', label: 'Payment Collections', icon: Wallet },
    ],
  },
  {
    title: 'Management & Platform',
    items: [
      { href: '/owner/notifications', label: 'Notifications', icon: Bell },
      { href: '/owner/public-profile', label: 'Public Profile', icon: Globe },
      { href: '/owner/billing', label: 'SaaS Subscription', icon: ShieldCheck, badge: 'Active' },
      { href: '/owner/settings', label: 'Settings', icon: Settings },
    ],
  },
];

type OwnerUser = {
  id?: string;
  email?: string;
  mobile?: string;
  name?: string;
};

type PropertyOption = {
  id: string;
  name: string;
  city?: string;
  address?: string;
};

export default function OwnerLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<OwnerUser | null>(null);
  const [propertyName, setPropertyName] = useState<string>('All Properties');
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('all');
  const [propertyDropdownOpen, setPropertyDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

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
        setUser({ email: 'owner@demo-a.example' });
      }
    } else {
      setUser({ email: 'owner@demo-a.example' });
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
      } else {
        setPropertyName('Demo PG Alpha');
      }
    } catch {
      setPropertyName('Demo PG Alpha');
    }
  };

  useEffect(() => {
    loadOwnerState();

    const handleAuthChange = () => {
      loadOwnerState();
    };

    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('apnaspace_auth_change', handleAuthChange);

    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('apnaspace_auth_change', handleAuthChange);
    };
  }, []);

  // Keyboard dismiss for dropdowns
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPropertyDropdownOpen(false);
        setProfileDropdownOpen(false);
        setMobileMenuOpen(false);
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
        })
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
      setPropertyName('');
      window.location.href = '/login?role=owner';
    }
  };

  const ownerDisplayName = user?.email?.split('@')[0] || user?.mobile || 'PG Owner';
  const ownerInitial = ownerDisplayName.charAt(0).toUpperCase();

  const currentNavTitle =
    navSections.flatMap((s) => s.items).find((i) => i.href === pathname)?.label ||
    (pathname === '/owner' ? 'Dashboard Overview' : pathname.replace('/owner/', '').replace('-', ' '));

  return (
    <PortalAuthGuard
      portal="owner"
      portalName="PG Owner Portal"
      allowedRoles={['PG_OWNER', 'PLATFORM_SUPER_ADMIN']}
      fallbackLoginUrl="/login?role=owner"
    >
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row font-sans">
        {/* ================= MOBILE HEADER ================= */}
        <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-3 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-sm text-slate-900 leading-tight">ApnaSpace</h1>
              <p className="text-[10px] text-slate-500 font-medium truncate max-w-[130px]">
                {propertyName || 'Owner Portal'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/owner/notifications"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 transition relative"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-blue-600" />
            </Link>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* ================= DESKTOP DARK SIDEBAR ================= */}
        <aside className="hidden md:flex w-64 h-screen sticky top-0 bg-slate-950 text-slate-300 shrink-0 flex-col justify-between border-r border-slate-800/80 shadow-xl select-none z-20">
          <div className="flex-1 flex flex-col min-h-0">
            {/* Brand Logo Header */}
            <div className="p-5 border-b border-slate-800/80">
              <Link href="/owner" className="flex items-center group">
                <Logo theme="dark" height={36} badge="Owner" priority />
              </Link>

              {/* Active Property Indicator & Quick Switcher */}
              <div className="mt-3.5 relative">
                <button
                  type="button"
                  onClick={() => setPropertyDropdownOpen((prev) => !prev)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 flex items-center justify-between text-xs transition text-left group"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                    <span className="font-semibold text-slate-200 truncate text-[11px] group-hover:text-white">
                      {propertyName || 'All Properties'}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-200 shrink-0" />
                </button>

                {/* Sidebar Property Dropdown */}
                {propertyDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40 cursor-default"
                      onClick={() => setPropertyDropdownOpen(false)}
                    />
                    <div className="absolute left-0 right-0 mt-2 z-50 bg-slate-900 border border-slate-750 rounded-2xl shadow-2xl py-2 text-xs divide-y divide-slate-800 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-3 py-1.5 flex items-center justify-between text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                        <span>Select Property</span>
                        <span className="text-blue-400">{properties.length} PGs</span>
                      </div>
                      <div className="py-1 px-1 max-h-48 overflow-y-auto space-y-0.5">
                        <button
                          type="button"
                          onClick={() => handleSelectProperty('all', 'All Properties')}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl transition text-left ${
                            selectedPropertyId === 'all'
                              ? 'bg-blue-600 text-white font-bold'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <span className="truncate">All Properties</span>
                          {selectedPropertyId === 'all' && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                        {properties.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleSelectProperty(p.id, p.name)}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl transition text-left ${
                              selectedPropertyId === p.id
                                ? 'bg-blue-600 text-white font-bold'
                                : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <span className="truncate">{p.name}</span>
                            {selectedPropertyId === p.id && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        ))}
                      </div>
                      <div className="pt-1.5 px-2">
                        <Link
                          href="/owner/properties"
                          onClick={() => setPropertyDropdownOpen(false)}
                          className="flex items-center justify-center gap-1 w-full py-1 text-[11px] font-bold text-blue-400 hover:text-blue-300"
                        >
                          <span>Manage Properties</span>
                          <ChevronRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Navigation Groups */}
            <nav className="flex-1 overflow-y-auto p-3 space-y-4 text-xs font-semibold scrollbar-thin scrollbar-thumb-slate-800">
              {navSections.map((section) => (
                <div key={section.title} className="space-y-1">
                  <p className="px-3 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    {section.title}
                  </p>
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl transition duration-150 group ${
                          isActive
                            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-md shadow-blue-600/25'
                            : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`h-4 w-4 shrink-0 transition-transform group-hover:scale-110 ${
                              isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-200'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>
                        {item.badge && (
                          <span
                            className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md shrink-0 uppercase tracking-wider ${
                              isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-900 text-blue-400 border border-blue-500/20'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              ))}

              {/* Direct Logout Option in Navigation List */}
              <div className="pt-2 border-t border-slate-900/90">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-rose-400 hover:text-white hover:bg-rose-950/50 transition duration-150 group border border-rose-900/40 font-semibold"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <LogOut className="h-4 w-4 shrink-0 text-rose-400 group-hover:scale-110 transition-transform" />
                    <span className="truncate">Sign Out</span>
                  </div>
                  <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wider bg-rose-950/90 text-rose-300 border border-rose-800/60">
                    Exit
                  </span>
                </button>
              </div>
            </nav>
          </div>

          {/* Owner Profile Card at Bottom (Always Pinned) */}
          <div className="p-3 border-t border-slate-800/80 bg-slate-950/90 shrink-0">
            <div className="p-2.5 rounded-2xl bg-slate-900/70 border border-slate-800/90 flex items-center justify-between gap-2.5">
              <Link
                href="/owner/settings"
                className="flex items-center gap-2.5 min-w-0 hover:opacity-90 transition group flex-1"
                title="Account Settings"
              >
                <div className="relative shrink-0">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-xs shadow-xs">
                    {ownerInitial}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-slate-950" />
                </div>
                <div className="min-w-0 truncate">
                  <div className="text-xs font-bold text-white truncate group-hover:text-blue-400 transition">
                    {user?.email || 'PG Owner'}
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-400 inline shrink-0" />
                    <span className="truncate">Verified Owner</span>
                  </div>
                </div>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-400 hover:text-white bg-rose-950/50 hover:bg-rose-900/60 border border-rose-900/40 transition shrink-0"
                title="Sign Out"
                aria-label="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </aside>

        {/* ================= MOBILE DRAWER ================= */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 max-w-[300px] w-full bg-slate-950 text-slate-100 shadow-2xl flex flex-col z-50 border-r border-slate-800">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center">
                  <Logo theme="dark" height={30} badge="Owner" priority />
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile Property Switcher */}
              <div className="p-3 border-b border-slate-800/80 bg-slate-900/40">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 px-1">
                  Active Property
                </p>
                <select
                  value={selectedPropertyId}
                  onChange={(e) => {
                    const chosenId = e.target.value;
                    if (chosenId === 'all') {
                      handleSelectProperty('all', 'All Properties');
                    } else {
                      const match = properties.find((p) => p.id === chosenId);
                      handleSelectProperty(chosenId, match?.name || 'Selected Property');
                    }
                  }}
                  className="w-full bg-slate-900 border border-slate-750 text-slate-200 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="all">All Properties (Overview)</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs font-semibold">
                {navSections.map((section) => (
                  <div key={section.title} className="space-y-1">
                    <p className="px-3 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      {section.title}
                    </p>
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl transition ${
                            isActive
                              ? 'bg-blue-600 text-white font-bold'
                              : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Icon className="w-4 h-4 shrink-0" />
                            <span>{item.label}</span>
                          </div>
                          {item.badge && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-blue-400">
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </div>

              <div className="p-4 border-t border-slate-800 bg-slate-950/80">
                <div className="space-y-2">
                  <div className="text-xs font-bold text-white truncate">
                    {user?.email || 'PG Owner'}
                  </div>
                  <button
                    onClick={() => {
                      handleLogout();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-400 bg-rose-950/40 hover:bg-rose-900/50 transition border border-rose-900/40"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= MAIN CONTENT PANE ================= */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto pb-16 md:pb-0">
          {/* Desktop Top Header Bar with interactive Option Menus */}
          <header className="hidden md:flex sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-6 py-2.5 items-center justify-between shadow-2xs">
            {/* Left: Breadcrumbs */}
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Link
                href="/owner"
                className="hover:text-blue-600 flex items-center gap-1.5 text-slate-400 transition"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Owner Portal</span>
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span className="font-bold text-slate-900 capitalize">{currentNavTitle}</span>
            </div>

            {/* Right: Property Switcher Option Menu & Profile Option Menu */}
            <div className="flex items-center gap-3">
              {/* Interactive Property Switcher Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  id="property-switcher-btn"
                  aria-expanded={propertyDropdownOpen}
                  aria-haspopup="true"
                  onClick={() => {
                    setPropertyDropdownOpen((prev) => !prev);
                    setProfileDropdownOpen(false);
                  }}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                    propertyDropdownOpen
                      ? 'bg-blue-50/80 border-blue-400 text-blue-700 shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200 text-slate-700 shadow-2xs'
                  }`}
                  title="Switch Active Property"
                >
                  <Building2 className="w-3.5 h-3.5 text-blue-600" />
                  <span className="truncate max-w-[140px]">
                    {propertyName || 'All Properties'}
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                      propertyDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {/* Property Switcher Options Dropdown */}
                {propertyDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40 cursor-default"
                      onClick={() => setPropertyDropdownOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 z-50 w-64 bg-white/98 backdrop-blur-xl rounded-2xl shadow-2xl border border-slate-200/90 py-2 text-left text-xs divide-y divide-slate-100 ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-3 py-1.5 flex items-center justify-between">
                        <span className="font-extrabold text-[10px] text-slate-400 tracking-wider uppercase">
                          Select Property Branch
                        </span>
                        <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                          {properties.length} PG{properties.length === 1 ? '' : 's'}
                        </span>
                      </div>

                      <div className="py-1 px-1.5 max-h-56 overflow-y-auto space-y-0.5">
                        <button
                          type="button"
                          onClick={() => handleSelectProperty('all', 'All Properties')}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition ${
                            selectedPropertyId === 'all'
                              ? 'bg-blue-50 text-blue-700 font-bold'
                              : 'text-slate-700 hover:bg-slate-50 font-medium'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">All Properties</span>
                          </div>
                          {selectedPropertyId === 'all' && (
                            <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          )}
                        </button>

                        {properties.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleSelectProperty(p.id, p.name)}
                            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition ${
                              selectedPropertyId === p.id
                                ? 'bg-blue-50 text-blue-700 font-bold'
                                : 'text-slate-700 hover:bg-slate-50 font-medium'
                            }`}
                          >
                            <div className="flex items-center gap-2 truncate">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                              <span className="truncate">{p.name}</span>
                            </div>
                            {selectedPropertyId === p.id && (
                              <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            )}
                          </button>
                        ))}
                      </div>

                      <div className="pt-1.5 px-2">
                        <Link
                          href="/owner/properties"
                          onClick={() => setPropertyDropdownOpen(false)}
                          className="flex items-center justify-center gap-1.5 w-full py-1.5 rounded-xl text-blue-600 hover:bg-blue-50 font-bold transition text-center"
                        >
                          <span>Manage All Properties</span>
                          <ChevronRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Notifications Link */}
              <Link
                href="/owner/notifications"
                className="relative p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600" />
              </Link>

              {/* Public Profile Link */}
              <Link
                href="/owner/public-profile"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-blue-300 text-xs font-semibold text-slate-700 hover:text-blue-600 bg-white shadow-2xs transition"
              >
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <span>Public Page</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </Link>

              {/* Owner Profile Option Menu */}
              <div className="relative">
                <button
                  type="button"
                  id="owner-profile-menu-btn"
                  aria-expanded={profileDropdownOpen}
                  aria-haspopup="true"
                  onClick={() => {
                    setProfileDropdownOpen((prev) => !prev);
                    setPropertyDropdownOpen(false);
                  }}
                  className={`flex items-center gap-2 p-1.5 pr-2.5 rounded-xl border transition ${
                    profileDropdownOpen
                      ? 'bg-slate-100 border-slate-300 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs'
                  }`}
                  title="Owner Account Menu"
                >
                  <div className="relative">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-xs shadow-xs">
                      {ownerInitial}
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-1 ring-white" />
                  </div>
                  <span className="text-xs font-bold text-slate-800 max-w-[110px] truncate">
                    {ownerDisplayName}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                      profileDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {/* Profile Option Menu Dropdown */}
                {profileDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40 cursor-default"
                      onClick={() => setProfileDropdownOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 z-50 w-64 bg-white/98 backdrop-blur-xl rounded-2xl shadow-2xl border border-slate-200/90 py-2 text-left text-xs divide-y divide-slate-100 ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-150">
                      {/* User Info Header */}
                      <div className="px-3.5 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-sm shadow-xs shrink-0">
                            {ownerInitial}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-extrabold text-slate-900 truncate text-xs">
                              {ownerDisplayName}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {user?.email || 'owner@apnaspace.example'}
                            </p>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                            <ShieldCheck className="w-3 h-3 text-emerald-600" />
                            Verified Owner
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400 truncate max-w-[100px]">
                            {propertyName || 'Demo PG'}
                          </span>
                        </div>
                      </div>

                      {/* Menu Options Group 1 */}
                      <div className="py-1 px-1.5 space-y-0.5">
                        <Link
                          href="/owner/settings"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center justify-between px-2.5 py-2 rounded-xl text-slate-700 hover:bg-slate-50 font-medium transition"
                        >
                          <div className="flex items-center gap-2.5">
                            <Settings className="w-4 h-4 text-slate-500" />
                            <span>Owner Settings</span>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        </Link>
                        <Link
                          href="/owner/billing"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center justify-between px-2.5 py-2 rounded-xl text-slate-700 hover:bg-slate-50 font-medium transition"
                        >
                          <div className="flex items-center gap-2.5">
                            <ShieldCheck className="w-4 h-4 text-emerald-600" />
                            <span>SaaS Subscription</span>
                          </div>
                          <span className="text-[9px] font-extrabold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-md">
                            Active
                          </span>
                        </Link>
                        <Link
                          href="/owner/public-profile"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center justify-between px-2.5 py-2 rounded-xl text-slate-700 hover:bg-slate-50 font-medium transition"
                        >
                          <div className="flex items-center gap-2.5">
                            <Globe className="w-4 h-4 text-blue-500" />
                            <span>Public Listing Page</span>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                        </Link>
                        <Link
                          href="/owner/payments"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center justify-between px-2.5 py-2 rounded-xl text-slate-700 hover:bg-slate-50 font-medium transition"
                        >
                          <div className="flex items-center gap-2.5">
                            <Wallet className="w-4 h-4 text-indigo-500" />
                            <span>Payment Collections</span>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        </Link>
                      </div>

                      {/* Menu Options Group 2: Sign Out */}
                      <div className="p-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileDropdownOpen(false);
                            handleLogout();
                          }}
                          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-rose-600 hover:bg-rose-50 font-bold transition text-left"
                        >
                          <LogOut className="w-4 h-4 text-rose-500" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* Children View */}
          <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full flex-1">{children}</div>
        </div>

        {/* ================= MOBILE BOTTOM NAVIGATION BAR ================= */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-1.5 shadow-lg flex items-center justify-around text-[10px] font-semibold text-slate-500 safe-area-inset-bottom">
          <Link
            href="/owner"
            className={`flex flex-col items-center py-1 transition ${
              pathname === '/owner' ? 'text-blue-600 font-bold' : 'hover:text-slate-900'
            }`}
          >
            <Home className="w-4 h-4 mb-0.5" />
            <span>Home</span>
          </Link>
          <Link
            href="/owner/properties"
            className={`flex flex-col items-center py-1 transition ${
              pathname.startsWith('/owner/properties')
                ? 'text-blue-600 font-bold'
                : 'hover:text-slate-900'
            }`}
          >
            <Building2 className="w-4 h-4 mb-0.5" />
            <span>Properties</span>
          </Link>
          <Link
            href="/owner/rooms"
            className={`flex flex-col items-center py-1 transition ${
              pathname.startsWith('/owner/rooms') ? 'text-blue-600 font-bold' : 'hover:text-slate-900'
            }`}
          >
            <Bed className="w-4 h-4 mb-0.5" />
            <span>Rooms</span>
          </Link>
          <Link
            href="/owner/residents"
            className={`flex flex-col items-center py-1 transition ${
              pathname.startsWith('/owner/residents')
                ? 'text-blue-600 font-bold'
                : 'hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4 mb-0.5" />
            <span>Residents</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center py-1 hover:text-slate-900 transition"
          >
            <Menu className="w-4 h-4 mb-0.5" />
            <span>More</span>
          </button>
        </nav>
      </div>
    </PortalAuthGuard>
  );
}
