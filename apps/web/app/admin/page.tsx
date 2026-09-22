'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Building2,
  CheckCircle2,
  AlertCircle,
  Home,
  DoorOpen,
  BedDouble,
  Users,
  Percent,
  CreditCard,
  Search,
  Activity,
  PlusCircle,
  ArrowRight,
  TrendingUp,
  Tag,
  PieChart,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type DashboardData = {
  kpis: {
    totalTenants: number;
    activeTenants: number;
    suspendedTenants: number;
    deactivatedTenants: number;
    totalProperties: number;
    totalRooms: number;
    totalBeds: number;
    occupiedBeds: number;
    availableBeds: number;
    maintenanceBeds: number;
    occupancyRate: number;
    platformRevenue: {
      configured: boolean;
      totalRevenuePaise: number;
      pendingOwnerDuesPaise: number;
      note: string;
    };
  };
  recentActivity: Array<{
    id: string;
    action: string;
    entityType: string;
    entityId: string;
    actorUserId?: string;
    createdAt: string;
    metadata?: Record<string, unknown>;
  }>;
};

type SearchResult = {
  tenants: Array<{ id: string; name: string; slug: string; status: string }>;
  properties: Array<{ id: string; name: string; tenant: { name: string } }>;
  owners: Array<{ id: string; email: string; fullName: string }>;
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Global Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult | null>(null);

  const token = () => (typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') ?? undefined : undefined);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<DashboardData>('/platform/dashboard', { token: token() });
      if (!res.success) {
        setError(res.error?.message || 'Failed to load platform dashboard');
        return;
      }
      setData(res.data);
    } catch {
      setError('Unable to connect to platform API. Ensure you are authenticated with Super Admin credentials.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }
    setSearchLoading(true);
    try {
      const res = await apiFetch<SearchResult>(`/platform/search?q=${encodeURIComponent(searchQuery)}`, {
        token: token(),
      });
      if (res.success) {
        setSearchResults(res.data);
      }
    } catch {
      // ignore
    } finally {
      setSearchLoading(false);
    }
  };

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand">Overview</span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Platform Command Center
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Real-time health, tenant fleet telemetry, and inventory metrics across all customer PGs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/pgs"
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-brand/20 hover:bg-brand/90 transition"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Onboard New PG</span>
          </Link>
        </div>
      </div>

      {/* Global Search Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 shadow-sm">
        <form onSubmit={handleSearch} className="flex items-center gap-3">
          <Search className="h-5 w-5 text-slate-500 shrink-0" />
          <input
            type="text"
            placeholder="Global search across all PGs, property names, or owner emails..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={searchLoading}
            className="rounded-lg bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition shrink-0"
          >
            {searchLoading ? 'Searching...' : 'Search'}
          </button>
        </form>

        {/* Global Search Results Dropdown/Box */}
        {searchResults && (
          <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400">Search Results</span>
              <button
                type="button"
                onClick={() => setSearchResults(null)}
                className="text-[11px] text-slate-500 hover:text-slate-300"
              >
                Clear
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {/* PGs */}
              <div className="rounded-xl bg-slate-900/60 p-3 border border-slate-800">
                <span className="text-slate-400 font-semibold mb-2 block">PGs ({searchResults.tenants.length})</span>
                {searchResults.tenants.length === 0 ? (
                  <p className="text-slate-600">No matching PGs</p>
                ) : (
                  <ul className="space-y-1.5">
                    {searchResults.tenants.map((t) => (
                      <li key={t.id}>
                        <Link href={`/admin/pgs/${t.id}`} className="text-brand hover:underline font-medium block truncate">
                          {t.name} <span className="text-[10px] text-slate-500">({t.slug})</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Properties */}
              <div className="rounded-xl bg-slate-900/60 p-3 border border-slate-800">
                <span className="text-slate-400 font-semibold mb-2 block">Properties ({searchResults.properties.length})</span>
                {searchResults.properties.length === 0 ? (
                  <p className="text-slate-600">No matching properties</p>
                ) : (
                  <ul className="space-y-1.5">
                    {searchResults.properties.map((p) => (
                      <li key={p.id} className="text-slate-200 truncate">
                        {p.name} <span className="text-[10px] text-slate-500">in {p.tenant.name}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Owners */}
              <div className="rounded-xl bg-slate-900/60 p-3 border border-slate-800">
                <span className="text-slate-400 font-semibold mb-2 block">Owners ({searchResults.owners.length})</span>
                {searchResults.owners.length === 0 ? (
                  <p className="text-slate-600">No matching owners</p>
                ) : (
                  <ul className="space-y-1.5">
                    {searchResults.owners.map((o) => (
                      <li key={o.id} className="text-slate-200 truncate">
                        {o.fullName || 'User'} <span className="text-[10px] text-slate-500">({o.email})</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Error alert */}
      {error && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* 10 KPI Cards Grid */}
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
          Fleet Health & Capacity KPIs
        </h2>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="h-28 rounded-2xl border border-slate-800 bg-slate-950/60 animate-pulse p-4" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* 1. Total Tenants */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">Total PGs</span>
                <Building2 className="h-4 w-4 text-slate-400" />
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-white">{data?.kpis.totalTenants ?? 0}</span>
                <span className="text-[10px] text-slate-500 block mt-1">Tenant accounts</span>
              </div>
            </div>

            {/* 2. Active PGs */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-400">Active PGs</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-emerald-300">{data?.kpis.activeTenants ?? 0}</span>
                <span className="text-[10px] text-slate-500 block mt-1">Operational</span>
              </div>
            </div>

            {/* 3. Suspended PGs */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-400">Suspended PGs</span>
                <AlertCircle className="h-4 w-4 text-amber-400" />
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-amber-300">{data?.kpis.suspendedTenants ?? 0}</span>
                <span className="text-[10px] text-slate-500 block mt-1">Action required</span>
              </div>
            </div>

            {/* 4. Total Properties */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">Properties</span>
                <Home className="h-4 w-4 text-slate-400" />
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-white">{data?.kpis.totalProperties ?? 0}</span>
                <span className="text-[10px] text-slate-500 block mt-1">Physical buildings</span>
              </div>
            </div>

            {/* 5. Total Rooms */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">Total Rooms</span>
                <DoorOpen className="h-4 w-4 text-slate-400" />
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-white">{data?.kpis.totalRooms ?? 0}</span>
                <span className="text-[10px] text-slate-500 block mt-1">Across all floors</span>
              </div>
            </div>

            {/* 6. Total Beds */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">Total Beds</span>
                <BedDouble className="h-4 w-4 text-slate-400" />
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-white">{data?.kpis.totalBeds ?? 0}</span>
                <span className="text-[10px] text-slate-500 block mt-1">Total inventory</span>
              </div>
            </div>

            {/* 7. Occupied Beds */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-sky-400">Occupied Beds</span>
                <Users className="h-4 w-4 text-sky-400" />
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-sky-300">{data?.kpis.occupiedBeds ?? 0}</span>
                <span className="text-[10px] text-slate-500 block mt-1">Active stays</span>
              </div>
            </div>

            {/* 8. Available Beds */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-400">Available Beds</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-emerald-300">{data?.kpis.availableBeds ?? 0}</span>
                <span className="text-[10px] text-slate-500 block mt-1">Ready for check-in</span>
              </div>
            </div>

            {/* 9. Overall Occupancy Rate */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-violet-400">Occupancy Rate</span>
                <Percent className="h-4 w-4 text-violet-400" />
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-violet-300">
                    {data?.kpis.occupancyRate ?? 0}%
                  </span>
                  <TrendingUp className="h-3.5 w-3.5 text-violet-400" />
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bg-violet-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, data?.kpis.occupancyRate ?? 0)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 10. Platform Revenue & SaaS MRR */}
            <Link
              href="/admin/revenue"
              className="group rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5 shadow-xs flex flex-col justify-between hover:border-emerald-400 transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-300 group-hover:text-emerald-200 transition">SaaS MRR</span>
                <CreditCard className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-emerald-300">
                  ₹{(((data?.kpis as any)?.mrrPaise ?? 0) / 100).toLocaleString('en-IN')}
                </span>
                <div className="flex items-center justify-between mt-1 text-[10px] text-emerald-200/80">
                  <span>ARR: ₹{(((data?.kpis as any)?.arrPaise ?? 0) / 100).toLocaleString('en-IN')}</span>
                  <span className="font-semibold underline">View &rarr;</span>
                </div>
              </div>
            </Link>
          </div>
        )}
      </div>

      {/* Two-column Section: Bed Breakdown & Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Quick Nav / Shortcuts */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Management Quick Access</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              href="/admin/pgs"
              className="group rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:border-brand transition"
            >
              <Building2 className="h-5 w-5 text-brand mb-2" />
              <h4 className="text-sm font-semibold text-white group-hover:text-brand transition">Tenant Management</h4>
              <p className="text-xs text-slate-400 mt-1">
                View, filter, suspend, and provision customer PG accounts.
              </p>
            </Link>

            <Link
              href="/admin/subscriptions"
              className="group rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:border-brand transition"
            >
              <CreditCard className="h-5 w-5 text-emerald-400 mb-2" />
              <h4 className="text-sm font-semibold text-white group-hover:text-brand transition">Subscriptions Fleet</h4>
              <p className="text-xs text-slate-400 mt-1">
                Lifecycle states, manual plan overrides, trial extensions.
              </p>
            </Link>

            <Link
              href="/admin/revenue"
              className="group rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:border-brand transition"
            >
              <TrendingUp className="h-5 w-5 text-amber-400 mb-2" />
              <h4 className="text-sm font-semibold text-white group-hover:text-brand transition">Platform Revenue</h4>
              <p className="text-xs text-slate-400 mt-1">
                MRR, ARR, plan breakdown, and owner dues.
              </p>
            </Link>

            <Link
              href="/admin/plans"
              className="group rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:border-brand transition"
            >
              <Tag className="h-5 w-5 text-sky-400 mb-2" />
              <h4 className="text-sm font-semibold text-white group-hover:text-brand transition">Plans & Entitlements</h4>
              <p className="text-xs text-slate-400 mt-1">
                Configure tiers, feature flags, quotas and pricing.
              </p>
            </Link>

            <Link
              href="/admin/analytics"
              className="group rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:border-brand transition"
            >
              <PieChart className="h-5 w-5 text-violet-400 mb-2" />
              <h4 className="text-sm font-semibold text-white group-hover:text-violet-400 transition">Global Analytics</h4>
              <p className="text-xs text-slate-400 mt-1">
                PG-by-PG occupancy rates, capacity distribution, and inventory.
              </p>
            </Link>
          </div>
        </div>

        {/* Recent Platform Activity */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-brand" />
              <h3 className="text-base font-bold text-white">Recent Platform Activity</h3>
            </div>
            <Link href="/admin/activity" className="text-xs text-brand hover:underline font-semibold">
              View All
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 bg-slate-900 rounded-lg" />
              ))}
            </div>
          ) : !data?.recentActivity || data.recentActivity.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No platform activity recorded yet.</p>
          ) : (
            <ul className="space-y-2.5">
              {data.recentActivity.slice(0, 5).map((act) => (
                <li key={act.id} className="flex items-center justify-between rounded-lg bg-slate-900/60 p-2.5 text-xs">
                  <div>
                    <span className="font-semibold text-slate-200">{act.action}</span>
                    <span className="text-[10px] text-slate-500 ml-2">on {act.entityType}</span>
                  </div>
                  <span className="text-[10px] text-slate-500">
                    {new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
