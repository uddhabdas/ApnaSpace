import Link from 'next/link';
import type { ReactNode } from 'react';

const links = [
  { href: '/manager', label: 'Dashboard' },
  { href: '/manager/properties', label: 'Properties' },
  { href: '/manager/rooms', label: 'Rooms & Beds' },
  { href: '/manager/occupancy', label: 'Occupancy' },
  { href: '/manager/residents', label: 'Residents' },
  { href: '/manager/checkouts', label: 'Checkouts' },
  { href: '/manager/invoices', label: 'Invoices' },
  { href: '/manager/payments', label: 'Payments' },
  { href: '/manager/rent-plans', label: 'Rent plans' },
  { href: '/manager/notifications', label: 'Notifications' },
];

export default function ManagerLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto flex min-h-screen max-w-7xl">
        <aside className="hidden w-56 border-r border-slate-200 bg-white p-5 md:block">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">ApnaSpace</p>
          <p className="mt-1 text-sm text-muted">Manager</p>
          <nav className="mt-8 flex flex-col gap-1 text-sm">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="rounded-lg px-3 py-2 hover:bg-slate-100">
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
