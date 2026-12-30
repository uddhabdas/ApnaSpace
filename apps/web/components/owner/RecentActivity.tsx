import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  UserPlus,
  Wrench,
  LogOut,
  Clock,
} from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';

export type ActivityItem = {
  id: string;
  type: 'payment' | 'resident' | 'maintenance' | 'checkout';
  title: string;
  subtitle: string;
  timestamp?: string;
};

const ICON_MAP = {
  payment: { icon: CheckCircle2, bg: 'bg-emerald-50', text: 'text-status-available' },
  resident: { icon: UserPlus, bg: 'bg-brand-light', text: 'text-brand' },
  maintenance: { icon: Wrench, bg: 'bg-amber-50', text: 'text-status-maintenance' },
  checkout: { icon: LogOut, bg: 'bg-orange-50', text: 'text-status-notice' },
};

export function RecentActivity({ items }: { items: ActivityItem[] }) {
  return (
    <Card>
      <CardHeader
        title="Recent Activity"
        subtitle="Latest updates across your properties"
        action={
          <Link
            href="/owner/operations"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-dark"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      />

      {items.length === 0 ? (
        <div className="py-8 text-center text-xs text-ink-light">
          No recent activity recorded yet.
        </div>
      ) : (
        <div className="space-y-3.5">
          {items.slice(0, 4).map((item) => {
            const style = ICON_MAP[item.type] || ICON_MAP.resident;
            const Icon = style.icon;
            return (
              <div key={item.id} className="flex items-start gap-3">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${style.bg} ${style.text}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-ink truncate">{item.title}</p>
                  <p className="text-[11px] text-ink-muted truncate mt-0.5">{item.subtitle}</p>
                </div>
                {item.timestamp && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-ink-light shrink-0">
                    <Clock className="w-3 h-3" />
                    {item.timestamp}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
