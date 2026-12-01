'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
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
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  LogOut,
  Building2,
  Sparkles,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PortalAuthGuard } from '@/components/auth/PortalAuthGuard';
import { Logo } from '@/components/ui/Logo';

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

const NAV_ITEMS = [
  { name: 'Dashboard', href: '/resident', icon: Home },
  { name: 'My Stay', href: '/resident/stay', icon: Bed },
  { name: 'Invoices & Rent', href: '/resident/invoices', icon: Receipt },
  { name: 'Maintenance', href: '/resident/maintenance', icon: Wrench },
  { name: 'KYC & Verification', href: '/resident/kyc', icon: ShieldCheck },
  { name: 'Notices', href: '/resident/notices', icon: Bell },
  { name: 'Move-Out', href: '/resident/checkout', icon: DoorOpen },
  { name: 'Community', href: '/resident/community', icon: Users },
  { name: 'Profile & Settings', href: '/resident/profile', icon: User },
  { name: 'Help & Support', href: '/resident/support', icon: LifeBuoy },
];

export default function ResidentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [resident, setResident] = useState<ResidentInfo | null>(null);
  const [loadingResident, setLoadingResident] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [demoLoggingIn, setDemoLoggingIn] = useState(false);

  const loadMe = async () => {
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('apnaspace_access_token') || undefined
        : undefined;

    if (!token) {
      setResident(null);
      setLoadingResident(false);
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
    } finally {
      setLoadingResident(false);
    }
  };

  useEffect(() => {
    loadMe();

    const handleAuthChange = () => {
      loadMe();
    };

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
  const propertyName = resident?.stays?.[0]?.property?.name || (resident ? 'ApnaSpace Residence' : '');
  const roomInfo = resident?.stays?.[0]?.bed?.room
    ? `Room ${resident.stays[0].bed.room.number} • Bed ${resident.stays[0].bed?.label || '1'}`
    : null;

  // Active breadcrumb / page title
  const currentNav = NAV_ITEMS.find(
    (item) => item.href === pathname || (item.href !== '/resident' && pathname.startsWith(item.href)),
  );
  const pageTitle = currentNav?.name || 'Resident Portal';

  return (
    <PortalAuthGuard
      portal="resident"
      portalName="Resident Portal"
      allowedRoles={['RESIDENT', 'PLATFORM_SUPER_ADMIN']}
      fallbackLoginUrl="/login?role=resident"
    >
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col font-sans">
        {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E2E8F0] shadow-subtle h-16 flex items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden p-2 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 transition-colors"
            aria-label="Open Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link href="/resident" className="flex items-center group">
            <Logo theme="light" height={34} badge="Resident" priority />
          </Link>

          <div className="hidden md:flex items-center gap-2 pl-4 ml-4 border-l border-[#E2E8F0] text-sm text-[#64748B]">
            <Link href="/resident" className="hover:text-[#1F4B99] transition-colors">
              Resident
            </Link>
            {currentNav && currentNav.href !== '/resident' && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span className="font-semibold text-[#0F172A]">{currentNav.name}</span>
              </>
            )}
          </div>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-3">
          {propertyName && (
            <div className="hidden lg:flex items-center gap-1.5 text-xs font-medium text-[#64748B] bg-slate-50 border border-[#E2E8F0] px-2.5 py-1 rounded-full">
              <Building2 className="w-3.5 h-3.5 text-[#1F4B99]" />
              <span className="truncate max-w-[180px]">{propertyName}</span>
            </div>
          )}

          <Link
            href="/resident/notices"
            className="relative p-2 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 transition-colors"
            title="Notices & Announcements"
          >
            <Bell className="w-5 h-5" />
          </Link>

          {/* User Profile Menu */}
          <div className="relative">
            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center gap-2 p-1 pl-2 rounded-full hover:bg-slate-100 border border-transparent hover:border-[#E2E8F0] transition-colors"
            >
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-[#0F172A] leading-tight">
                  {residentName}
                </p>
                <p className="text-[10px] text-[#64748B] leading-none mt-0.5">
                  {roomInfo || 'Resident'}
                </p>
              </div>
              <div className="w-8 h-8 rounded-full bg-[#1F4B99] text-white flex items-center justify-center font-bold text-xs ring-2 ring-white shadow-sm">
                {residentName.charAt(0).toUpperCase()}
              </div>
            </button>

            {profileDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setProfileDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-float border border-[#E2E8F0] py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-4 py-2 border-b border-[#E2E8F0]">
                    <p className="text-sm font-semibold text-[#0F172A]">{residentName}</p>
                    <p className="text-xs text-[#64748B] truncate">{propertyName}</p>
                  </div>
                  <Link
                    href="/resident/profile"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#EEF4FF] hover:text-[#1F4B99] transition-colors"
                  >
                    <User className="w-4 h-4 text-[#64748B]" />
                    Profile & Emergency Contacts
                  </Link>
                  <Link
                    href="/resident/kyc"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#EEF4FF] hover:text-[#1F4B99] transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#64748B]" />
                    KYC & Documents
                  </Link>
                  <Link
                    href="/resident/support"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#EEF4FF] hover:text-[#1F4B99] transition-colors"
                  >
                    <LifeBuoy className="w-4 h-4 text-[#64748B]" />
                    Help & Support
                  </Link>
                  <div className="border-t border-[#E2E8F0] my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={`hidden md:flex flex-col bg-white border-r border-[#E2E8F0] transition-all duration-200 sticky top-16 h-[calc(100vh-4rem)] z-20 ${
            collapsed ? 'w-16' : 'w-64'
          }`}
        >
          <div className="flex-1 py-4 overflow-y-auto px-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== '/resident' && pathname.startsWith(item.href));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all group ${
                    active
                      ? 'bg-[#EEF4FF] text-[#1F4B99] font-semibold'
                      : 'text-[#64748B] hover:text-[#0F172A] hover:bg-slate-50'
                  }`}
                  title={collapsed ? item.name : undefined}
                >
                  <Icon
                    className={`w-5 h-5 flex-shrink-0 transition-colors ${
                      active ? 'text-[#1F4B99]' : 'text-[#64748B] group-hover:text-[#0F172A]'
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.name}</span>}
                </Link>
              );
            })}
          </div>

          {/* Sidebar Collapse Toggle */}
          <div className="p-3 border-t border-[#E2E8F0] flex items-center justify-between">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="w-full flex items-center justify-center p-2 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 transition-colors text-xs font-medium"
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <div className="flex items-center gap-2">
                  <ChevronLeft className="w-4 h-4" />
                  <span>Collapse Sidebar</span>
                </div>
              )}
            </button>
          </div>
        </aside>

        {/* Page Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Slide-Out Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 max-w-[280px] w-full bg-white shadow-2xl flex flex-col z-50">
            <div className="p-4 border-b border-[#E2E8F0] flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#1F4B99] text-white flex items-center justify-center font-bold text-sm">
                  AS
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">ApnaSpace</h3>
                  <p className="text-[10px] text-[#64748B] font-medium">{propertyName}</p>
                </div>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== '/resident' && pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors ${
                      active
                        ? 'bg-[#EEF4FF] text-[#1F4B99] font-semibold'
                        : 'text-[#64748B] hover:text-[#0F172A] hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>

            <div className="p-4 border-t border-[#E2E8F0] bg-slate-50/50">
                  <div className="flex items-center gap-2.5 mb-3">
                    <div className="w-9 h-9 rounded-full bg-[#1F4B99] text-white flex items-center justify-center font-bold text-xs">
                      {residentName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F172A] truncate">{residentName}</p>
                      <p className="text-[10px] text-[#64748B] truncate">{roomInfo || 'Resident'}</p>
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Fixed Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#E2E8F0] px-2 py-1.5 shadow-[0_-2px_10px_rgba(0,0,0,0.05)] flex items-center justify-around safe-area-inset-bottom">
        <Link
          href="/resident"
          className={`flex flex-col items-center py-1 px-2 rounded-lg text-[10px] font-semibold transition-colors ${
            pathname === '/resident' ? 'text-[#1F4B99]' : 'text-[#64748B] hover:text-[#0F172A]'
          }`}
        >
          <Home className="w-5 h-5 mb-0.5" />
          <span>Home</span>
        </Link>
        <Link
          href="/resident/invoices"
          className={`flex flex-col items-center py-1 px-2 rounded-lg text-[10px] font-semibold transition-colors ${
            pathname.startsWith('/resident/invoices')
              ? 'text-[#1F4B99]'
              : 'text-[#64748B] hover:text-[#0F172A]'
          }`}
        >
          <Receipt className="w-5 h-5 mb-0.5" />
          <span>Invoices</span>
        </Link>
        <Link
          href="/resident/maintenance"
          className={`flex flex-col items-center py-1 px-2 rounded-lg text-[10px] font-semibold transition-colors ${
            pathname.startsWith('/resident/maintenance')
              ? 'text-[#1F4B99]'
              : 'text-[#64748B] hover:text-[#0F172A]'
          }`}
        >
          <Wrench className="w-5 h-5 mb-0.5" />
          <span>Maintain</span>
        </Link>
        <Link
          href="/resident/community"
          className={`flex flex-col items-center py-1 px-2 rounded-lg text-[10px] font-semibold transition-colors ${
            pathname.startsWith('/resident/community')
              ? 'text-[#1F4B99]'
              : 'text-[#64748B] hover:text-[#0F172A]'
          }`}
        >
          <Users className="w-5 h-5 mb-0.5" />
          <span>Community</span>
        </Link>
        <Link
          href="/resident/profile"
          className={`flex flex-col items-center py-1 px-2 rounded-lg text-[10px] font-semibold transition-colors ${
            pathname.startsWith('/resident/profile')
              ? 'text-[#1F4B99]'
              : 'text-[#64748B] hover:text-[#0F172A]'
          }`}
        >
          <User className="w-5 h-5 mb-0.5" />
          <span>Profile</span>
        </Link>
      </nav>
    </div>
    </PortalAuthGuard>
  );
}
