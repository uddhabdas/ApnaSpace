'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  LogOut,
  Menu,
  MoreHorizontal,
  RefreshCw,
  Settings,
  WifiOff,
  X,
} from 'lucide-react';
import { checkApiHealth, getApiBaseUrl } from '@/lib/api';
import { Logo } from '@/components/ui/Logo';
import { Avatar } from '@/components/ui/Avatar';
import { Dropdown } from '@/components/ui/Dropdown';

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
    activeBar: string;
    badgeBg: string;
    rolePill: string;
    avatarBg: string;
    mobileActive: string;
    mobileActiveBg: string;
    topBar: string;
    profileGradient: string;
  }
> = {
  owner: {
    activeItem:
      'bg-[#EDF3FF] text-[#1D4ED8] font-semibold shadow-subtle border border-[#2563EB]/15',
    activeIcon: 'text-[#2563EB]',
    activeBar: 'bg-[#2563EB]',
    badgeBg: 'bg-[#EDF3FF] text-[#1D4ED8] border border-[#2563EB]/15',
    rolePill: 'bg-[#EDF3FF] text-[#1D4ED8] border-[#2563EB]/20',
    avatarBg: 'bg-[#EDF3FF] text-[#1D4ED8] border border-[#2563EB]/20',
    mobileActive: 'text-[#2563EB]',
    mobileActiveBg: 'bg-[#EDF3FF]',
    topBar: 'from-[#2563EB] via-[#1D4ED8] to-[#101B35]',
    profileGradient: 'from-[#EDF3FF] via-white to-[#FAF8F4]',
  },
  manager: {
    activeItem:
      'bg-[#E7F4EE] text-[#087A55] font-semibold shadow-subtle border border-[#087A55]/15',
    activeIcon: 'text-[#087A55]',
    activeBar: 'bg-[#087A55]',
    badgeBg: 'bg-[#E7F4EE] text-[#087A55] border border-[#087A55]/15',
    rolePill: 'bg-[#E7F4EE] text-[#087A55] border-[#087A55]/20',
    avatarBg: 'bg-[#E7F4EE] text-[#087A55] border border-[#087A55]/20',
    mobileActive: 'text-[#087A55]',
    mobileActiveBg: 'bg-[#E7F4EE]',
    topBar: 'from-[#087A55] via-emerald-600 to-[#101B35]',
    profileGradient: 'from-[#E7F4EE] via-white to-[#FAF8F4]',
  },
  resident: {
    activeItem:
      'bg-[#EDF3FF] text-[#1D4ED8] font-semibold shadow-subtle border border-[#1D4ED8]/15',
    activeIcon: 'text-[#1D4ED8]',
    activeBar: 'bg-[#1D4ED8]',
    badgeBg: 'bg-[#EDF3FF] text-[#1D4ED8] border border-[#1D4ED8]/15',
    rolePill: 'bg-[#EDF3FF] text-[#1D4ED8] border-[#1D4ED8]/20',
    avatarBg: 'bg-[#EDF3FF] text-[#1D4ED8] border border-[#1D4ED8]/20',
    mobileActive: 'text-[#1D4ED8]',
    mobileActiveBg: 'bg-[#EDF3FF]',
    topBar: 'from-[#2563EB] via-[#1D4ED8] to-[#101B35]',
    profileGradient: 'from-[#EDF3FF] via-white to-[#FAF8F4]',
  },
  admin: {
    activeItem:
      'bg-[#F0EBE3] text-[#101B35] font-semibold shadow-subtle border border-[#101B35]/15',
    activeIcon: 'text-[#101B35]',
    activeBar: 'bg-[#101B35]',
    badgeBg: 'bg-[#F0EBE3] text-[#101B35] border border-[#101B35]/15',
    rolePill: 'bg-[#F0EBE3] text-[#101B35] border-[#101B35]/20',
    avatarBg: 'bg-[#F0EBE3] text-[#101B35] border border-[#101B35]/20',
    mobileActive: 'text-[#101B35]',
    mobileActiveBg: 'bg-[#F0EBE3]',
    topBar: 'from-[#101B35] via-[#1E293B] to-[#2563EB]',
    profileGradient: 'from-[#F0EBE3] via-white to-[#FAF8F4]',
  },
};

type PortalShellProps = {
  theme: PortalTheme;
  portalBadge: string;
  homeHref: string;
  sections: PortalNavSection[];
  userLabel?: string;
  userSubLabel?: string;
  headerLeft?: React.ReactNode;
  headerActions?: React.ReactNode;
  sidebarFooter?: React.ReactNode;
  showSidebarProfile?: boolean;
  notificationsHref?: string;
  helpHref?: string;
  settingsHref?: string;
  mobileBottomNav?: PortalNavItem[];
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
  headerLeft,
  headerActions,
  sidebarFooter,
  showSidebarProfile = false,
  notificationsHref,
  helpHref,
  settingsHref,
  mobileBottomNav,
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

  const renderNav = (isCollapsed: boolean) => (
    <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
      {sections.map((section, idx) => (
        <div key={section.title || idx} className="space-y-1">
          {section.title && !isCollapsed && (
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-ink-light">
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
                className={`group relative flex items-center justify-between gap-2.5 rounded-[10px] px-3 py-2 text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 ${isActive
                  ? styles.activeItem
                  : 'text-ink-muted hover:bg-surface-soft/70 hover:text-ink'
                  } ${isCollapsed ? 'justify-center px-2' : ''}`}
              >
                {isActive && !isCollapsed && (
                  <span
                    className={`absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full ${styles.activeBar}`}
                  />
                )}
                <div className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${isActive ? styles.activeIcon : 'text-ink-light group-hover:text-ink'
                      }`}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </div>
                {!isCollapsed && item.badge && (
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${styles.badgeBg}`}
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
    <div className="min-h-screen bg-surface text-ink flex overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col sticky top-0 h-screen bg-white border-r border-surface-border transition-all duration-200 shrink-0 ${collapsed ? 'w-[76px]' : 'w-[252px]'
          }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-surface-border">
          <Link href={homeHref} className="flex items-center overflow-hidden">
            {collapsed ? (
              <Logo variant="icon" height={28} />
            ) : (
              <Logo height={28} />
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-ink-light hover:text-ink hover:bg-slate-100 transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Owner / User Profile Block */}
        {showSidebarProfile && (
          <div className={`px-3 pt-3 pb-2 border-b border-surface-border/70 ${collapsed ? 'flex justify-center' : ''}`}>
            {collapsed ? (
              <Avatar name={userLabel || portalBadge} size="sm" />
            ) : (
              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface border border-surface-border">
                <Avatar name={userLabel || portalBadge} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-ink truncate">
                    {userLabel || portalBadge}
                  </div>
                  <span
                    className={`inline-flex items-center mt-0.5 px-1.5 py-0.2 rounded-md text-[10px] font-semibold border ${styles.rolePill}`}
                  >
                    {portalBadge}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {renderNav(collapsed)}

        <div className="p-3 border-t border-surface-border space-y-1">
          {!collapsed && sidebarFooter}
          {helpHref && (
            <Link
              href={helpHref}
              title={collapsed ? 'Help & Support' : undefined}
              className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink hover:bg-slate-100 transition-colors ${collapsed ? 'justify-center px-2' : ''
                }`}
            >
              <HelpCircle className="w-4 h-4 shrink-0 text-ink-light" />
              {!collapsed && <span>Help & Support</span>}
            </Link>
          )}
          <button
            type="button"
            onClick={onLogout}
            className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink-muted hover:text-status-overdue hover:bg-red-50 transition-colors ${collapsed ? 'justify-center px-2' : ''
              }`}
            title="Sign out"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-float">
            <div className="h-14 px-4 flex items-center justify-between border-b border-surface-border">
              <Link href={homeHref} className="flex items-center">
                <Logo height={26} badge={portalBadge} />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-ink-muted hover:bg-slate-100"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {showSidebarProfile && (
              <div className="px-4 py-3 border-b border-surface-border flex items-center gap-3 bg-surface">
                <Avatar name={userLabel || portalBadge} size="md" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-ink truncate">
                    {userLabel || portalBadge}
                  </div>
                  {userSubLabel && (
                    <div className="text-[11px] text-ink-muted truncate">{userSubLabel}</div>
                  )}
                </div>
              </div>
            )}
            {renderNav(false)}
            <div className="p-3 border-t border-surface-border space-y-1">
              {sidebarFooter}
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-status-overdue hover:bg-red-50 transition-colors"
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
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 h-14 md:h-16 bg-[#FAF8F4]/90 backdrop-blur-md border-b border-surface-border px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-xl text-ink-muted hover:bg-slate-100 transition-colors shrink-0"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link href={homeHref} className="md:hidden shrink-0">
              <Logo variant="icon" height={24} />
            </Link>

            {headerLeft ? (
              <div className="hidden md:flex items-center gap-3 min-w-0 flex-1">{headerLeft}</div>
            ) : (
              <div className="min-w-0 flex items-center gap-2">
                <span className="text-sm sm:text-base font-bold text-ink truncate">
                  {activeNavLabel}
                </span>
                <span
                  className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${styles.rolePill}`}
                >
                  {portalBadge}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {apiOnline === true && (
              <span
                title="Connected to ApnaSpace API"
                className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50/90 border border-emerald-200/70 text-[11px] font-semibold text-emerald-700"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Live</span>
              </span>
            )}
            {headerActions}

            {notificationsHref && (
              <Link
                href={notificationsHref}
                className="relative p-2 rounded-[10px] text-ink-muted hover:text-ink hover:bg-slate-100/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-status-overdue ring-2 ring-white" />
              </Link>
            )}

            {helpHref && (
              <Link
                href={helpHref}
                className="hidden sm:inline-flex p-2 rounded-xl text-ink-muted hover:text-ink hover:bg-slate-100 transition-colors"
                aria-label="Help & Support"
                title="Help & Support"
              >
                <HelpCircle className="w-[18px] h-[18px]" />
              </Link>
            )}

            {/* User Avatar + Account Dropdown */}
            <div className="pl-1.5 sm:pl-2 sm:border-l border-surface-border">
              <Dropdown
                align="right"
                trigger={
                  <div className="flex items-center gap-2 rounded-xl p-1 hover:bg-slate-100 transition-colors">
                    <Avatar name={userLabel || portalBadge} size="sm" />
                    <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-ink-light" />
                  </div>
                }
              >
                <div className="px-3.5 py-2 border-b border-surface-border">
                  <div className="text-xs font-bold text-ink truncate">
                    {userLabel || portalBadge}
                  </div>
                  {userSubLabel && (
                    <div className="text-[11px] text-ink-muted truncate">{userSubLabel}</div>
                  )}
                </div>
                {settingsHref && (
                  <Link
                    href={settingsHref}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs text-ink hover:bg-surface"
                  >
                    <Settings className="w-3.5 h-3.5 text-ink-muted" />
                    <span>Account Settings</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-status-overdue hover:bg-red-50 text-left"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </Dropdown>
            </div>
          </div>
        </header>

        {/* Offline API Banner */}
        {apiOnline === false && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Cannot reach the ApnaSpace API at{' '}
                <code className="font-mono font-semibold">{getApiBaseUrl()}</code>.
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
        <main
          className={`flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-up ${mobileBottomNav ? 'pb-24 md:pb-8' : ''
            }`}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      {mobileBottomNav && mobileBottomNav.length > 0 && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/90 backdrop-blur-xl border-t border-surface-border/90 shadow-float px-2 py-1.5 flex items-center justify-around"
        >
          {mobileBottomNav.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== homeHref && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 px-2.5 rounded-xl min-w-[56px] text-[10px] font-semibold transition-all ${isActive ? `${styles.mobileActive} ${styles.mobileActiveBg}` : 'text-ink-muted hover:text-ink'
                  }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-[64px]">{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 py-1 px-2 rounded-xl min-w-[56px] text-[10px] font-semibold text-ink-muted"
          >
            <MoreHorizontal className="w-5 h-5" />
            <span>More</span>
          </button>
        </nav>
      )}
    </div>
  );
}
