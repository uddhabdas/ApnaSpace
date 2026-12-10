'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Building2, Home, Search, UserCheck } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

export type MarketingNavId = 'home' | 'find-pg' | 'cities' | 'pricing' | 'owner';

type MarketingShellProps = {
  children: ReactNode;
  activeNav?: MarketingNavId;
  /** Replaces center nav links (e.g. find-pg search bar). */
  headerCenter?: ReactNode;
  /** Optional row below main nav (e.g. filter chips). */
  subHeader?: ReactNode;
  showMobileNav?: boolean;
  omitNavLinks?: boolean;
};

const NAV: { id: MarketingNavId | 'how'; href: string; label: string; anchor?: boolean }[] = [
  { id: 'home', href: '/', label: 'Stays' },
  { id: 'find-pg', href: '/find-pg', label: 'Find PG' },
  { id: 'cities', href: '/cities', label: 'Cities' },
  { id: 'how', href: '/#how-it-works', label: 'How It Works' },
  { id: 'owner', href: '/register', label: 'List Your PG' },
  { id: 'pricing', href: '/pricing', label: 'Pricing' },
];

function navClass(active: boolean) {
  return active
    ? 'text-ink font-semibold'
    : 'text-slate-600 hover:text-brand transition';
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
    <div className="min-h-screen bg-slate-50 text-ink selection:bg-brand selection:text-white flex flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 h-16">
          <Link href="/" className="flex shrink-0 items-center">
            <Logo height={34} priority />
          </Link>

          {headerCenter ? (
            <div className="hidden min-w-0 flex-1 px-4 md:flex">{headerCenter}</div>
          ) : omitNavLinks ? null : (
            <nav className="hidden items-center gap-7 text-[13px] font-medium lg:flex">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={navClass(item.id !== 'how' && item.id === activeNav)}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/login"
              className="rounded-full px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-ink transition"
            >
              Sign In
            </Link>
            <Link
              href="/find-pg"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-brand-dark transition"
            >
              Explore Stays
            </Link>
          </div>
        </div>
        {subHeader}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white py-12 px-4 sm:px-6 text-xs text-slate-500">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 grid grid-cols-2 gap-8 sm:grid-cols-4">
            <div>
              <div className="mb-4">
                <Link href="/" className="inline-block">
                  <Logo height={30} />
                </Link>
              </div>
              <p className="text-xs leading-relaxed text-slate-500">
                Verified PGs, hostels, and co-living — zero brokerage, digital KYC, and UPI rent
                receipts in one place.
              </p>
            </div>
            <div>
              <div className="mb-3 font-bold text-ink">Discovery</div>
              <ul className="space-y-2">
                <li>
                  <Link href="/find-pg" className="hover:text-brand transition">
                    Browse PGs
                  </Link>
                </li>
                <li>
                  <Link href="/cities" className="hover:text-brand transition">
                    Popular Cities
                  </Link>
                </li>
                <li>
                  <Link href="/find-pg?city=Bengaluru" className="hover:text-brand transition">
                    PGs in Bengaluru
                  </Link>
                </li>
                <li>
                  <Link href="/find-pg?city=Pune" className="hover:text-brand transition">
                    PGs in Pune
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <div className="mb-3 font-bold text-ink">Portals</div>
              <ul className="space-y-2">
                <li>
                  <Link href="/resident" className="hover:text-brand transition">
                    Resident Portal
                  </Link>
                </li>
                <li>
                  <Link href="/owner" className="hover:text-brand transition">
                    Owner Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/manager" className="hover:text-brand transition">
                    Manager Desk
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <div className="mb-3 font-bold text-ink">Company</div>
              <ul className="space-y-2">
                <li>
                  <Link href="/pricing" className="hover:text-brand transition">
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-brand transition">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-brand transition">
                    List Your PG
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-200/80 pt-6 sm:flex-row">
            <p>© {new Date().getFullYear()} ApnaSpace Technologies Pvt Ltd.</p>
            <div className="flex items-center gap-6">
              <Link href="/terms" className="hover:text-brand transition">
                Terms
              </Link>
              <Link href="/privacy" className="hover:text-brand transition">
                Privacy
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {showMobileNav ? (
        <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-between border-t border-slate-200 bg-white/95 px-6 py-2 text-[11px] font-semibold text-slate-500 shadow-lg backdrop-blur-md md:hidden">
          <Link
            href="/"
            className={`flex flex-col items-center ${activeNav === 'home' ? 'font-bold text-brand' : ''}`}
          >
            <Home className="mb-0.5 h-5 w-5" />
            <span>Stays</span>
          </Link>
          <Link
            href="/find-pg"
            className={`flex flex-col items-center hover:text-brand transition ${activeNav === 'find-pg' ? 'font-bold text-brand' : ''}`}
          >
            <Search className="mb-0.5 h-5 w-5" />
            <span>Search</span>
          </Link>
          <Link
            href="/cities"
            className={`flex flex-col items-center hover:text-brand transition ${activeNav === 'cities' ? 'font-bold text-brand' : ''}`}
          >
            <Building2 className="mb-0.5 h-5 w-5" />
            <span>Cities</span>
          </Link>
          <Link href="/login" className="flex flex-col items-center hover:text-brand transition">
            <UserCheck className="mb-0.5 h-5 w-5" />
            <span>Account</span>
          </Link>
        </nav>
      ) : null}
    </div>
  );
}