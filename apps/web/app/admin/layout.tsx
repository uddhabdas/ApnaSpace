import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  LayoutDashboard,
  Building2,
  PieChart,
  History,
  ShieldAlert,
  ArrowLeft,
  ExternalLink,
  CreditCard,
  Tag,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';

const adminLinks = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/pgs', label: 'Tenants / PGs', icon: Building2 },
  { href: '/admin/subscriptions', label: 'Subscriptions', icon: CreditCard },
  { href: '/admin/plans', label: 'Plans & Pricing', icon: Tag },
  { href: '/admin/revenue', label: 'Revenue Analytics', icon: TrendingUp },
  { href: '/admin/pending-payments', label: 'Pending Dues', icon: AlertCircle },
  { href: '/admin/analytics', label: 'Bed Analytics', icon: PieChart },
  { href: '/admin/activity', label: 'Platform Activity', icon: History },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-950 p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white font-bold shadow-md shadow-brand/30">
              AS
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand">ApnaSpace</p>
              <h2 className="text-sm font-bold text-white tracking-tight">Platform Control Plane</h2>
            </div>
          </div>

          <div className="mb-6 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-300 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>Super Admin Access Only</span>
          </div>

          <nav className="flex flex-col gap-1.5 text-sm font-medium">
            {adminLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-slate-400 hover:bg-slate-800/80 hover:text-white transition"
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 border-t border-slate-800/80 space-y-2 text-xs">
          <Link
            href="/find-pg"
            target="_blank"
            className="flex items-center justify-between rounded-lg px-3 py-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <span>Public PG Discovery</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Back to ApnaSpace</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 bg-slate-900 min-h-screen overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
