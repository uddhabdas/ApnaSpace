import React from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';

export type UpcomingCheckoutItem = {
  id: string;
  residentName: string;
  roomLabel: string;
  checkoutDate: string;
};

export function UpcomingCheckouts({ items }: { items: UpcomingCheckoutItem[] }) {
  return (
    <Card>
      <CardHeader
        title="Upcoming Check-outs"
        subtitle="Scheduled move-outs & notice periods"
        action={
          <Link
            href="/owner/checkouts"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-dark"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      />

      {items.length === 0 ? (
        <div className="py-8 text-center text-xs text-ink-light">
          No upcoming check-outs scheduled.
        </div>
      ) : (
        <div className="space-y-3">
          {items.slice(0, 4).map((item) => (
            <Link
              key={item.id}
              href="/owner/checkouts"
              className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-surface-border/80 hover:bg-surface transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar name={item.residentName} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink truncate">
                    {item.residentName}
                  </p>
                  <p className="text-[11px] text-ink-muted truncate">{item.roomLabel}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted shrink-0">
                <Calendar className="w-3 h-3 text-ink-light" />
                {item.checkoutDate}
              </span>
            </Link>
          ))}
        </div>
      )}
    </Card>
  );
}
