'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  Home,
  Users,
  Bed,
  BarChart3,
  Menu,
  X,
  LogOut,
  Wrench,
  CheckCircle2,
  Layers,
  Receipt,
  Bell,
  DoorOpen,
} from 'lucide-react';

import { PortalAuthGuard } from '@/components/auth/PortalAuthGuard';
import { Logo } from '@/components/ui/Logo';

const links = [
  { href: '/manager', label: 'Dashboard', icon: Home },
  { href: '/manager/residents', label: 'Residents', icon: Users },
  { href: '/manager/occupancy', label: 'Room Occupancy', icon: Bed },
  { href: '/manager/properties', label: 'Properties', icon: Building2 },
  { href: '/manager/rooms', label: 'Rooms & Beds', icon: Layers },
  { href: '/manager/checkouts', label: 'Checkouts', icon: DoorOpen },
  { href: '/manager/invoices', label: 'Invoices & Reports', icon: Receipt },
  { href: '/manager/rent-plans', label: 'Rent Plans', icon: BarChart3 },
  { href: '/owner/analytics', label: 'Analytics & Insights', icon: BarChart3 },
  { href: '/manager/notifications', label: 'Notifications', icon: Bell },
];

export default function ManagerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
      <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
        {/* Top Mobile & Desktop Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 h-14 sm:h-16 flex items-center justify-between px-4 sm:px-6 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link href="/manager" className="flex items-center">
              <Logo height={32} badge="Manager" />
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded-full text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Sunrise PG &amp; Hostel • HSR Layout</span>
            </div>

            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

      {/* Main Container */}
      <div className="mx-auto flex flex-1 w-full max-w-7xl">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex flex-col w-60 border-r border-slate-200 bg-white p-4 space-y-1">
          <div className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            Manager Desk
          </div>
          <nav className="flex-1 space-y-1">
            {links.map((link) => {
              const active = pathname === link.href;
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition ${
                    active
                      ? 'bg-blue-50 text-blue-600 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Page Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 pb-20 md:pb-6">{children}</main>
      </div>

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 max-w-[260px] w-full bg-white shadow-2xl flex flex-col z-50">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center">
                <Logo height={28} badge="Manager" />
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {links.map((link) => {
                const active = pathname === link.href;
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition ${
                      active
                        ? 'bg-blue-50 text-blue-600 font-bold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Fixed Bottom Navigation Bar (Section 4 Mobile) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-1.5 shadow-lg flex items-center justify-around text-[10px] font-semibold text-slate-500 safe-area-inset-bottom">
        <Link
          href="/manager"
          className={`flex flex-col items-center py-0.5 ${
            pathname === '/manager' ? 'text-blue-600 font-bold' : 'hover:text-slate-800'
          }`}
        >
          <Home className="w-4 h-4 mb-0.5" />
          <span>Home</span>
        </Link>
        <Link
          href="/manager/residents"
          className={`flex flex-col items-center py-0.5 ${
            pathname.startsWith('/manager/residents') ? 'text-blue-600 font-bold' : 'hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4 mb-0.5" />
          <span>Residents</span>
        </Link>
        <Link
          href="/manager/occupancy"
          className={`flex flex-col items-center py-0.5 ${
            pathname.startsWith('/manager/occupancy') ? 'text-blue-600 font-bold' : 'hover:text-slate-800'
          }`}
        >
          <Bed className="w-4 h-4 mb-0.5" />
          <span>Rooms</span>
        </Link>
        <Link
          href="/manager/invoices"
          className={`flex flex-col items-center py-0.5 ${
            pathname.startsWith('/manager/invoices') ? 'text-blue-600 font-bold' : 'hover:text-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4 mb-0.5" />
          <span>Reports</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center py-0.5 hover:text-slate-800"
        >
          <Menu className="w-4 h-4 mb-0.5" />
          <span>More</span>
        </button>
      </nav>
    </div>
    </PortalAuthGuard>
  );
}
