'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Building2, Home, Search, User } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

export type MarketingNavId = 'home' | 'find-pg' | 'cities' | 'pricing' | 'owner';

type MarketingShellProps = {
  children: ReactNode;
  activeNav?: MarketingNavId;
  headerCenter?: ReactNode;
  subHeader?: ReactNode;
  showMobileNav?: boolean;
  omitNavLinks?: boolean;
};

const NAV: { id: MarketingNavId | 'how'; href: string; label: string }[] = [
  { id: 'home', href: '/', label: 'Home' },
  { id: 'find-pg', href: '/find-pg', label: 'Find a PG' },
  { id: 'cities', href: '/cities', label: 'Cities' },
  { id: 'how', href: '/#how-it-works', label: 'How it works' },
  { id: 'pricing', href: '/pricing', label: 'For owners' },
];

function linkClass(active: boolean) {
  return active
    ? 'text-ink'
    : 'text-slate-600 hover:text-ink transition-colors';
}

export function MarketingShell({
  children,
  activeNav = 'home',
  headerCenter,
  subHeader,
  showMobileNav = true,
  omitNavLinks = false,
}: MarketingShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-ink selection:bg-brand selection:text-white">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center">
            <Logo height={32} priority />
          </Link>

          {headerCenter ? (
            <div className="hidden min-w-0 flex-1 px-2 md:flex">{headerCenter}</div>
          ) : omitNavLinks ? null : (
            <nav className="hidden items-center gap-8 text-sm font-medium lg:flex">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={linkClass(item.id !== 'how' && item.id === activeNav)}
                >
                  {item.label}
                </Link>
              ))}
              <Link href="/register" className={linkClass(activeNav === 'owner')}>
                List your PG
              </Link>
            </nav>
          )}

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/login"
              className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 sm:inline-flex"
            >
              Sign in
            </Link>
            <Link href="/find-pg" className="btn-primary !rounded-lg !px-4 !py-2 text-sm">
              Search PGs
            </Link>
          </div>
        </div>
        {subHeader}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2 lg:col-span-1">
              <Logo height={28} />
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-600">
                PG and hostel discovery for residents. Operations software for owners who want rent
                and occupancy in one place.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Find a stay</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <Link href="/find-pg" className="hover:text-brand">
                    Search listings
                  </Link>
                </li>
                <li>
                  <Link href="/cities" className="hover:text-brand">
                    Browse by city
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Sign in</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <Link href="/login" className="hover:text-brand">
                    Resident or staff login
                  </Link>
                </li>
                <li>
                  <Link href="/owner" className="hover:text-brand">
                    Owner dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/pricing" className="hover:text-brand">
                    Owner pricing
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Legal</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <Link href="/terms" className="hover:text-brand">
                    Terms
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-brand">
                    Privacy
                  </Link>
                </li>
                <li>
                  <a
                    href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@apnaspace.app'}`}
                    className="hover:text-brand"
                  >
                    support@apnaspace.app
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <p className="mt-10 border-t border-slate-100 pt-6 text-xs text-slate-500">
            © {new Date().getFullYear()} ApnaSpace Technologies Pvt Ltd.
          </p>
        </div>
      </footer>

      {showMobileNav ? (
        <nav className="fixed bottom-0 left-0 right-0 z-40 flex border-t border-slate-200 bg-white px-2 py-1.5 md:hidden">
          {(
            [
              { href: '/', icon: Home, label: 'Home', id: 'home' as const },
              { href: '/find-pg', icon: Search, label: 'Search', id: 'find-pg' as const },
              { href: '/cities', icon: Building2, label: 'Cities', id: 'cities' as const },
              { href: '/login', icon: User, label: 'Sign in', id: null },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = item.id === activeNav;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-1 flex-col items-center gap-0.5 py-1 text-[10px] font-medium ${
                  active ? 'text-brand' : 'text-slate-500'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}