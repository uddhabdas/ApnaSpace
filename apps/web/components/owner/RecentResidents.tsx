import React from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';
import { PaymentStatusBadge } from './PaymentStatusBadge';

export type RecentResidentRow = {
  id: string;
  name: string;
  propertyRoom: string;
  monthlyRent?: string;
  paymentStatus: string;
};

export function RecentResidents({ residents }: { residents: RecentResidentRow[] }) {
  return (
    <Card padding="none" className="overflow-hidden">
      <div className="px-5 pt-5 pb-3">
        <CardHeader
          title="Recent Residents"
          subtitle="Latest active and onboarding residents"
          className="mb-0"
          action={
            <Link
              href="/owner/residents"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-dark"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        />
      </div>

      {residents.length === 0 ? (
        <div className="px-5 py-10 text-center text-xs text-ink-light">
          No residents found for this selection.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-y border-surface-border bg-surface/80">
                <th className="py-2.5 px-4 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Name
                </th>
                <th className="py-2.5 px-4 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Property / Room
                </th>
                <th className="py-2.5 px-4 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Rent
                </th>
                <th className="py-2.5 px-4 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Status
                </th>
                <th className="py-2.5 px-4 text-right text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border/70">
              {residents.slice(0, 5).map((r) => (
                <tr key={r.id} className="hover:bg-surface transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={r.name} size="sm" />
                      <span className="text-xs font-semibold text-ink truncate max-w-[130px]">
                        {r.name}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-ink-muted whitespace-nowrap">
                    {r.propertyRoom}
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold text-ink whitespace-nowrap">
                    {r.monthlyRent || '—'}
                  </td>
                  <td className="py-3 px-4">
                    <PaymentStatusBadge status={r.paymentStatus} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link
                      href={`/owner/residents/${r.id}`}
                      className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-ink-muted hover:text-brand hover:bg-brand-light transition-colors"
                      aria-label={`View ${r.name}`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
