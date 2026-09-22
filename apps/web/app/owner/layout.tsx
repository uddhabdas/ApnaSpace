import Link from 'next/link';
import type { ReactNode } from 'react';

const links = [
  { href: '/owner', label: 'Dashboard' },
  { href: '/owner/properties', label: 'Properties' },
  { href: '/owner/rooms', label: 'Rooms & Beds' },
  { href: '/owner/occupancy', label: 'Occupancy' },
  { href: '/owner/residents', label: 'Residents' },
  { href: '/owner/checkouts', label: 'Checkouts' },
  { href: '/owner/invoices', label: 'Invoices' },
  { href: '/owner/payments', label: 'Payments' },
  { href: '/owner/rent-plans', label: 'Rent plans' },
  { href: '/owner/public-profile', label: 'Public Profile' },
  { href: '/owner/billing', label: 'Plan & Billing' },
  { href: '/owner/notifications', label: 'Notifications' },
  { href: '/owner/settings', label: 'Settings' },
];

export default function OwnerLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 text-ink">
      <div className="mx-auto flex min-h-screen max-w-7xl">
        <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white p-5 md:block">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">ApnaSpace</p>
          <p className="mt-1 text-sm text-muted">Owner</p>
          <nav className="mt-8 flex flex-col gap-1 text-sm">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </aside>
        <div className="flex-1 px-4 py-8 md:px-8">{children}</div>
      </div>
    </div>
  );
}
