import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';

interface OccupancyOverviewProps {
  totalBeds: number;
  occupied: number;
  available: number;
  maintenance: number;
}

export function OccupancyOverview({
  totalBeds,
  occupied,
  available,
  maintenance,
}: OccupancyOverviewProps) {
  const safeTotal = Math.max(totalBeds, 1);
  const occupiedPct = Math.round((occupied / safeTotal) * 100);
  const availablePct = Math.round((available / safeTotal) * 100);
  const maintenancePct = Math.max(0, 100 - occupiedPct - availablePct);

  return (
    <Card>
      <CardHeader
        title="Occupancy Overview"
        subtitle={`${occupiedPct}% portfolio utilization across ${totalBeds} beds`}
        action={
          <Link
            href="/owner/occupancy"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-dark"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      />

      {/* Multi-segment bar */}
      <div className="h-4 w-full rounded-full bg-slate-100 p-0.5 overflow-hidden flex gap-0.5 shadow-inner">
        {occupied > 0 && (
          <div
            className="h-full rounded-l-full bg-gradient-to-r from-sky-500 to-blue-600 transition-all duration-500"
            style={{ width: `${(occupied / safeTotal) * 100}%` }}
            title={`Occupied: ${occupied}`}
          />
        )}
        {available > 0 && (
          <div
            className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-500"
            style={{ width: `${(available / safeTotal) * 100}%` }}
            title={`Available: ${available}`}
          />
        )}
        {maintenance > 0 && (
          <div
            className="h-full rounded-r-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-500"
            style={{ width: `${Math.max(maintenancePct, 2)}%` }}
            title={`Maintenance: ${maintenance}`}
          />
        )}
      </div>

      {/* Stat Legend */}
      <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-surface-border">
        <div className="rounded-xl bg-sky-50/60 border border-sky-100/80 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
            <span className="w-2.5 h-2.5 rounded-full bg-status-occupied" />
            <span>Occupied</span>
          </div>
          <p className="mt-1 text-lg font-extrabold text-ink tabular-nums">{occupied}</p>
        </div>
        <div className="rounded-xl bg-emerald-50/60 border border-emerald-100/80 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
            <span className="w-2.5 h-2.5 rounded-full bg-status-available" />
            <span>Available</span>
          </div>
          <p className="mt-1 text-lg font-extrabold text-ink tabular-nums">{available}</p>
        </div>
        <div className="rounded-xl bg-amber-50/60 border border-amber-100/80 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
            <span className="w-2.5 h-2.5 rounded-full bg-status-maintenance" />
            <span>Maintenance</span>
          </div>
          <p className="mt-1 text-lg font-extrabold text-ink tabular-nums">{maintenance}</p>
        </div>
      </div>
    </Card>
  );
}
