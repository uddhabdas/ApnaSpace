'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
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
  LogOut,
  Search,
  Calendar,
  Download,
  Bell,
  Menu,
  X,
  ChevronRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

import { PortalAuthGuard } from '@/components/auth/PortalAuthGuard';
import { Logo } from '@/components/ui/Logo';

const ADMIN_NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/pgs', label: 'Tenants / Operators', icon: Building2 },
  { href: '/admin/properties', label: 'Properties', icon: Home },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/subscriptions', label: 'Subscriptions', icon: CreditCard },
  { href: '/admin/revenue', label: 'Payments & Revenue', icon: Banknote },
  { href: '/admin/payouts', label: 'Payouts & Commissions', icon: Percent },
  { href: '/admin/analytics', label: 'Platform Analytics', icon: LineChart },
  { href: '/admin/support', label: 'Support & Tickets', icon: LifeBuoy },
  { href: '/admin/plans', label: 'Content Management', icon: FileText },
  { href: '/admin/activity', label: 'Audit Logs', icon: History },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [user, setUser] = useState<{
    id?: string;
    email?: string;
    fullName?: string;
    role?: string;
    isPlatformSuperAdmin?: boolean;
  } | null>(null);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [authToast, setAuthToast] = useState<string | null>(null);

  // Synchronize authentication state
  useEffect(() => {
    const syncUser = () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') : null;
        const stored = typeof window !== 'undefined' ? localStorage.getItem('apnaspace_user') : null;
        if (token && stored) {
          const parsed = JSON.parse(stored);
          setUser(parsed);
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
      window.location.href = '/admin/login';
    }
  };

  // If visiting the dedicated Admin Login page, bypass the dashboard shell and guard
  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  return (
    <PortalAuthGuard
      portal="admin"
      portalName="Super Admin Portal"
      allowedRoles={['PLATFORM_SUPER_ADMIN']}
      fallbackLoginUrl="/admin/login"
    >
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col md:flex-row font-sans">
        {/* Toast Alert */}
        {authToast && (
        <div className="fixed top-4 right-4 z-50 bg-[#0F172A] text-white px-4 py-2.5 rounded-xl border border-blue-500/40 shadow-2xl flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-top-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>{authToast}</span>
        </div>
      )}

      {/* Desktop Sidebar (Dark Navy matching Mockup #0F172A / #0B132B) */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 bg-[#0F172A] text-slate-300 border-r border-slate-800 sticky top-0 h-screen z-30">
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800/80">
          <Link href="/admin" className="flex items-center group">
            <Logo theme="dark" height={36} badge="Super Admin" priority />
          </Link>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {ADMIN_NAV.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== '/admin' && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  active
                    ? 'bg-blue-600 text-white font-semibold shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon
                  className={`w-4 h-4 flex-shrink-0 ${
                    active ? 'text-white' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Bottom Profile Pill */}
        <div className="p-3 border-t border-slate-800/80">
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/60">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                  {user?.fullName ? user.fullName[0].toUpperCase() : 'A'}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-slate-900" />
              </div>
              <div className="truncate">
                <p className="text-xs font-semibold text-white leading-tight truncate">
                  {user?.fullName || 'Super Admin'}
                </p>
                <p className="text-[10px] text-blue-400 font-medium leading-none mt-0.5 truncate">
                  {user?.email || 'admin@apnaspace.example'}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700/50 transition-colors shrink-0 ml-1"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#E2E8F0] h-16 flex items-center justify-between px-4 sm:px-6 shadow-subtle">
          {/* Mobile hamburger + Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="md:hidden flex items-center">
              <Logo theme="light" height={28} badge="Admin" priority />
            </div>

            {/* Desktop Global Search Bar */}
            <div className="hidden md:flex items-center relative w-80 lg:w-96">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                placeholder="Search tenants, properties, users, transactions..."
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-[#E2E8F0] rounded-xl text-xs text-[#0F172A] focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-[#94A3B8]"
              />
            </div>
          </div>

          {/* Right Controls: Date Filter, Export, Notification, Quick Auth status */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Super Admin Active</span>
            </div>

            <button className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-slate-50 shadow-subtle transition-colors">
              <Calendar className="w-3.5 h-3.5 text-[#64748B]" />
              <span>Oct 1, 2026 - Oct 31, 2026</span>
            </button>

            <button className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-slate-50 shadow-subtle transition-colors">
              <Download className="w-3.5 h-3.5 text-[#64748B]" />
              <span>Export</span>
            </button>

            <div className="relative">
              <button className="p-2 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 transition-colors">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
              </button>
            </div>

            <div className="flex items-center gap-2 pl-2 border-l border-[#E2E8F0]">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold text-xs ring-2 ring-white shadow-sm">
                {user?.fullName ? user.fullName[0].toUpperCase() : 'A'}
              </div>
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-20 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Menu Drawer (1.4 Mobile Landing Layout) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 max-w-[280px] w-full bg-[#0F172A] text-slate-300 shadow-2xl flex flex-col z-50 animate-in slide-in-from-left duration-200">
            {/* Header */}
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                  A
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">ApnaSpace</h3>
                  <p className="text-[10px] text-blue-400 font-semibold uppercase">
                    Welcome, Admin!
                  </p>
                </div>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Nav Links */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {ADMIN_NAV.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                      active
                        ? 'bg-blue-600 text-white font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            {/* Footer Profile & Logout */}
            <div className="p-4 border-t border-slate-800 space-y-2">
              <div>
                <div className="flex items-center gap-2 mb-2 px-1">
                  <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                    {user?.fullName ? user.fullName[0].toUpperCase() : 'A'}
                  </div>
                  <div className="truncate">
                    <p className="text-xs font-semibold text-white truncate">{user?.fullName || 'Super Admin'}</p>
                    <p className="text-[10px] text-slate-400 truncate">{user?.email || 'admin@apnaspace.example'}</p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Fixed Bottom Nav (2. Dashboard Mobile) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#E2E8F0] px-3 py-1.5 shadow-[0_-2px_10px_rgba(0,0,0,0.05)] flex items-center justify-around">
        <Link
          href="/admin"
          className={`flex flex-col items-center py-1 px-2 text-[10px] font-semibold ${
            pathname === '/admin' ? 'text-blue-600' : 'text-[#64748B]'
          }`}
        >
          <LayoutDashboard className="w-5 h-5 mb-0.5" />
          <span>Home</span>
        </Link>
        <Link
          href="/admin/pgs"
          className={`flex flex-col items-center py-1 px-2 text-[10px] font-semibold ${
            pathname.startsWith('/admin/pgs') ? 'text-blue-600' : 'text-[#64748B]'
          }`}
        >
          <Building2 className="w-5 h-5 mb-0.5" />
          <span>Tenants</span>
        </Link>
        <Link
          href="/admin/revenue"
          className={`flex flex-col items-center py-1 px-2 text-[10px] font-semibold ${
            pathname.startsWith('/admin/revenue') ? 'text-blue-600' : 'text-[#64748B]'
          }`}
        >
          <Banknote className="w-5 h-5 mb-0.5" />
          <span>Reports</span>
        </Link>
        <Link
          href="/admin/support"
          className={`flex flex-col items-center py-1 px-2 text-[10px] font-semibold ${
            pathname.startsWith('/admin/support') ? 'text-blue-600' : 'text-[#64748B]'
          }`}
        >
          <LifeBuoy className="w-5 h-5 mb-0.5" />
          <span>Support</span>
        </Link>
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center py-1 px-2 text-[10px] font-semibold text-[#64748B]"
        >
          <Menu className="w-5 h-5 mb-0.5" />
          <span>More</span>
        </button>
      </nav>
    </div>
    </PortalAuthGuard>
  );
}
