'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  PieChart,
  BedDouble,
  Users,
  CheckCircle2,
  Wrench,
  Ban,
  Percent,
  TrendingUp,
  Search,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type BedAnalyticsData = {
  summary: {
    totalBeds: number;
    occupiedBeds: number;
    availableBeds: number;
    maintenanceBeds: number;
    blockedBeds: number;
    overallOccupancyRate: number;
  };
  pgBreakdown: Array<{
    tenantId: string;
    name: string;
    slug: string;
    status: string;
    totalBeds: number;
    occupiedBeds: number;
    availableBeds: number;
    maintenanceBeds: number;
    blockedBeds: number;
    occupancyRate: number;
  }>;
};

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<BedAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const token = () => (typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') ?? undefined : undefined);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<BedAnalyticsData>('/platform/analytics/beds', { token: token() });
      if (!res.success) {
        setError(res.error?.message || 'Failed to load bed analytics');
        return;
      }
      setData(res.data);
    } catch {
      setError('Connection to platform analytics endpoint failed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const filteredBreakdown = (data?.pgBreakdown || []).filter(
    (pg) =>
      pg.name.toLowerCase().includes(search.toLowerCase()) ||
      pg.slug.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-brand">Analytics</span>
        <h1 className="text-2xl font-extrabold text-white tracking-tight">Global Bed Capacity & Occupancy</h1>
        <p className="text-xs text-slate-400 mt-1">
          Platform-wide inventory distribution, occupancy performance, and maintenance tracking.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Summary KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-24 rounded-2xl border border-slate-800 bg-slate-950/60 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Total Beds */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 flex flex-col justify-between">
            <span className="text-xs font-semibold text-slate-400">Total Beds</span>
            <div className="mt-2">
              <span className="text-2xl font-bold text-white">{data?.summary.totalBeds ?? 0}</span>
            </div>
          </div>

          {/* Occupied */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 flex flex-col justify-between">
            <span className="text-xs font-semibold text-sky-400">Occupied</span>
            <div className="mt-2">
              <span className="text-2xl font-bold text-sky-300">{data?.summary.occupiedBeds ?? 0}</span>
            </div>
          </div>

          {/* Available */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 flex flex-col justify-between">
            <span className="text-xs font-semibold text-emerald-400">Available</span>
            <div className="mt-2">
              <span className="text-2xl font-bold text-emerald-300">{data?.summary.availableBeds ?? 0}</span>
            </div>
          </div>

          {/* Maintenance */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 flex flex-col justify-between">
            <span className="text-xs font-semibold text-amber-400">Maintenance</span>
            <div className="mt-2">
              <span className="text-2xl font-bold text-amber-300">{data?.summary.maintenanceBeds ?? 0}</span>
            </div>
          </div>

          {/* Blocked */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 flex flex-col justify-between">
            <span className="text-xs font-semibold text-slate-500">Blocked</span>
            <div className="mt-2">
              <span className="text-2xl font-bold text-slate-400">{data?.summary.blockedBeds ?? 0}</span>
            </div>
          </div>

          {/* Occupancy Rate */}
          <div className="rounded-2xl border border-violet-500/20 bg-violet-950/20 p-4 flex flex-col justify-between">
            <span className="text-xs font-semibold text-violet-300">Occupancy Rate</span>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-2xl font-bold text-violet-300">
                {data?.summary.overallOccupancyRate ?? 0}%
              </span>
              <TrendingUp className="h-3 w-3 text-violet-400" />
            </div>
          </div>
        </div>
      )}

      {/* PG Breakdown Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">PG-by-PG Capacity & Occupancy Breakdown</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live capacity and utilization across all individual customer PGs.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              placeholder="Filter by PG..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-brand focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/80 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3 font-semibold">PG Name</th>
                <th className="px-4 py-3 font-semibold text-center">Total Beds</th>
                <th className="px-4 py-3 font-semibold text-center text-sky-400">Occupied</th>
                <th className="px-4 py-3 font-semibold text-center text-emerald-400">Available</th>
                <th className="px-4 py-3 font-semibold text-center text-amber-400">Maintenance</th>
                <th className="px-4 py-3 font-semibold">Occupancy Rate</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Loading breakdown...
                  </td>
                </tr>
              ) : filteredBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No PGs match your search filter.
                  </td>
                </tr>
              ) : (
                filteredBreakdown.map((pg) => (
                  <tr key={pg.tenantId} className="hover:bg-slate-900/50 transition">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-white">{pg.name}</div>
                      <div className="text-[10px] font-mono text-slate-500">/{pg.slug}</div>
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-white">{pg.totalBeds}</td>
                    <td className="px-4 py-3.5 text-center font-semibold text-sky-300">{pg.occupiedBeds}</td>
                    <td className="px-4 py-3.5 text-center font-semibold text-emerald-300">{pg.availableBeds}</td>
                    <td className="px-4 py-3.5 text-center font-semibold text-amber-300">{pg.maintenanceBeds}</td>
                    <td className="px-4 py-3.5">
                      <div className="w-36 space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="font-bold text-slate-200">{pg.occupancyRate}%</span>
                        </div>
                        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              pg.occupancyRate >= 80
                                ? 'bg-emerald-500'
                                : pg.occupancyRate >= 50
                                ? 'bg-sky-500'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${Math.min(100, pg.occupancyRate)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/admin/pgs/${pg.tenantId}`}
                        className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition"
                      >
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
