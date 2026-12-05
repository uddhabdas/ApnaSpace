'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  RefreshCw,
  WifiOff,
  X,
} from 'lucide-react';
import { checkApiHealth, getApiBaseUrl } from '@/lib/api';
import { Logo } from '@/components/ui/Logo';

export type PortalTheme = 'owner' | 'manager' | 'resident' | 'admin';

export type PortalNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
};

export type PortalNavSection = {
  title?: string;
  items: PortalNavItem[];
};

const THEME_STYLES: Record<
  PortalTheme,
  {
    activeItem: string;
    activeIcon: string;
    badgeBg: string;
    rolePill: string;
    avatarBg: string;
    sidebarAccent: string;
  }
> = {
  owner: {
    activeItem:
      'bg-gradient-to-r from-[#1F4B99]/12 via-[#1F4B99]/6 to-transparent text-[#1F4B99] font-semibold border-l-[3px] border-[#1F4B99]',
    activeIcon: 'text-[#1F4B99]',
    badgeBg: 'bg-[#EEF4FF] text-[#1F4B99] border border-[#DBEAFE]',
    rolePill: 'bg-[#EEF4FF] text-[#1F4B99] border-[#DBEAFE]',
    avatarBg: 'bg-gradient-to-br from-[#1F4B99] to-[#122D5E] text-white',
    sidebarAccent: 'from-[#1F4B99]/5 to-transparent',
  },
  manager: {
    activeItem:
      'bg-gradient-to-r from-emerald-500/12 via-emerald-500/6 to-transparent text-emerald-700 font-semibold border-l-[3px] border-emerald-600',
    activeIcon: 'text-emerald-600',
    badgeBg: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    rolePill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    avatarBg: 'bg-gradient-to-br from-emerald-600 to-teal-700 text-white',
    sidebarAccent: 'from-emerald-500/5 to-transparent',
  },
  resident: {
    activeItem:
      'bg-gradient-to-r from-blue-600/12 via-blue-600/6 to-transparent text-blue-700 font-semibold border-l-[3px] border-blue-600',
    activeIcon: 'text-blue-600',
    badgeBg: 'bg-blue-50 text-blue-700 border border-blue-200',
    rolePill: 'bg-blue-50 text-blue-700 border-blue-200',
    avatarBg: 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white',
    sidebarAccent: 'from-blue-600/5 to-transparent',
  },
  admin: {
    activeItem:
      'bg-gradient-to-r from-indigo-600/12 via-indigo-600/6 to-transparent text-indigo-700 font-semibold border-l-[3px] border-indigo-600',
    activeIcon: 'text-indigo-600',
    badgeBg: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
    rolePill: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    avatarBg: 'bg-gradient-to-br from-indigo-600 to-slate-900 text-white',
    sidebarAccent: 'from-indigo-600/5 to-transparent',
  },
};

type PortalShellProps = {
  theme: PortalTheme;
  portalBadge: string;
  homeHref: string;
  sections: PortalNavSection[];
  userLabel?: string;
  userSubLabel?: string;
  headerActions?: React.ReactNode;
  sidebarFooter?: React.ReactNode;
  onLogout: () => void;
  children: React.ReactNode;
};

export function PortalShell({
  theme,
  portalBadge,
  homeHref,
  sections,
  userLabel,
  userSubLabel,
  headerActions,
  sidebarFooter,
  onLogout,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [checkingApi, setCheckingApi] = useState(false);

  const styles = THEME_STYLES[theme];

  const verifyApi = async () => {
    setCheckingApi(true);
    const ok = await checkApiHealth();
    setApiOnline(ok);
    setCheckingApi(false);
  };

  useEffect(() => {
    void verifyApi();
    const timer = setInterval(() => {
      void checkApiHealth().then(setApiOnline);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const activeNavLabel =
    sections
      .flatMap((s) => s.items)
      .find((item) => pathname === item.href || (item.href !== homeHref && pathname.startsWith(`${item.href}/`)))
      ?.label || portalBadge;

  const initials = (userLabel || portalBadge)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const renderNav = (isCollapsed: boolean) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {sections.map((section, idx) => (
        <div key={section.title || idx} className="space-y-1">
          {section.title && !isCollapsed && (
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {section.title}
            </div>
          )}
          {section.items.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== homeHref && pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                title={isCollapsed ? item.label : undefined}
                className={`group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-[13px] transition-all duration-150 ${
                  isActive
                    ? styles.activeItem
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border-l-[3px] border-transparent'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive ? styles.activeIcon : 'text-slate-400 group-hover:text-slate-700'
                    }`}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </div>
                {!isCollapsed && item.badge && (
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${styles.badgeBg}`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col sticky top-0 h-screen bg-white border-r border-slate-200/80 transition-all duration-200 shrink-0 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div
          className={`h-16 px-4 flex items-center justify-between border-b border-slate-200/70 bg-gradient-to-b ${styles.sidebarAccent}`}
        >
          <Link href={homeHref} className="flex items-center overflow-hidden">
            {collapsed ? (
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shadow-sm ${styles.avatarBg}`}
              >
                A
              </div>
            ) : (
              <Logo height={30} badge={portalBadge} />
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {renderNav(collapsed)}

        <div className="p-3 border-t border-slate-200/70 space-y-2">
          {!collapsed && sidebarFooter}
          <button
            type="button"
            onClick={onLogout}
            className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition ${
              collapsed ? 'justify-center' : ''
            }`}
            title="Sign out"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-float">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200">
              <Link href={homeHref} className="flex items-center">
                <Logo height={30} badge={portalBadge} />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNav(false)}
            <div className="p-3 border-t border-slate-200 space-y-2">
              {sidebarFooter}
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Frosted Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {activeNavLabel}
                </span>
                <span
                  className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${styles.rolePill}`}
                >
                  {portalBadge}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {headerActions}

            {/* User Avatar Chip */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-xs ${styles.avatarBg}`}
              >
                {initials || 'U'}
              </div>
              {userLabel && (
                <div className="hidden lg:block text-left leading-tight max-w-[140px]">
                  <div className="text-xs font-semibold text-slate-800 truncate">{userLabel}</div>
                  {userSubLabel && (
                    <div className="text-[10px] text-slate-400 truncate">{userSubLabel}</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Offline API Banner */}
        {apiOnline === false && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Cannot reach the ApnaSpace API at <code className="font-mono font-semibold">{getApiBaseUrl()}</code>.
                Start the backend server to load live data.
              </span>
            </div>
            <button
              type="button"
              onClick={verifyApi}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold transition"
            >
              <RefreshCw className={`w-3 h-3 ${checkingApi ? 'animate-spin' : ''}`} />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
