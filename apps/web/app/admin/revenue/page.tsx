'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  CreditCard,
  Building2,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
  ShieldAlert,
  Calendar,
  Layers,
  Receipt,
  Users,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type RevenueData = {
  totalRevenuePaise: number;
  mrrPaise: number;
  arrPaise: number;
  pendingOwnerDuesPaise: number;
  subscriptionCounts: {
    total: number;
    active: number;
    trial: number;
    pastDue: number;
    gracePeriod: number;
    suspended: number;
  };
  revenueByPg: Array<{
    tenantId: string;
    tenantName: string;
    tenantSlug: string;
    ownerName: string;
    ownerEmail?: string;
    ownerMobile?: string;
    planName: string;
    status: string;
    revenuePaise: number;
    paidInvoicesCount: number;
  }>;
  revenueByPlan: Array<{
    planId: string;
    planName: string;
    activeSubscriptions: number;
    totalRevenuePaise: number;
  }>;
  recentTransactions: Array<{
    id: string;
    paymentNumber: string;
    tenantName: string;
    amountPaise: number;
    planName: string;
    paidAt: string;
  }>;
};

export default function AdminRevenuePage() {
  const [data, setData] = useState<RevenueData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const token = () => (typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') ?? undefined : undefined);

  const fetchRevenue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<RevenueData>('/platform/billing/revenue', { token: token() });
      if (!res.success) {
        setError(res.error?.message || 'Failed to fetch platform revenue analytics');
      } else {
        setData(res.data);
      }
    } catch {
      setError('Unable to connect to revenue API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRevenue();
  }, [fetchRevenue]);

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand">Financial Telemetry</span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Platform SaaS Revenue</h1>
          <p className="mt-1 text-xs text-slate-400">
            Real software subscription payments, MRR run rate, and receivables across all commercial PG accounts.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/admin/pending-payments"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Pending Receivables</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-800 bg-rose-950/40 p-4 text-xs font-medium text-rose-300 flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Collected Revenue */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-400">Collected SaaS Revenue</span>
            <Receipt className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl md:text-3xl font-bold text-emerald-300">
              ₹{((data?.totalRevenuePaise ?? 0) / 100).toLocaleString('en-IN')}
            </span>
            <span className="text-[10px] text-slate-500 block mt-1">Settled subscription invoices</span>
          </div>
        </div>

        {/* MRR */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-sky-400">Monthly Recurring (MRR)</span>
            <TrendingUp className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl md:text-3xl font-bold text-sky-300">
              ₹{((data?.mrrPaise ?? 0) / 100).toLocaleString('en-IN')}
            </span>
            <span className="text-[10px] text-slate-500 block mt-1">Contracted monthly baseline</span>
          </div>
        </div>

        {/* ARR */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-violet-400">Annual Run Rate (ARR)</span>
            <Calendar className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl md:text-3xl font-bold text-violet-300">
              ₹{((data?.arrPaise ?? 0) / 100).toLocaleString('en-IN')}
            </span>
            <span className="text-[10px] text-slate-500 block mt-1">MRR extrapolated annualized</span>
          </div>
        </div>

        {/* Pending Owner Dues */}
        <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-300">Outstanding Dues</span>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl md:text-3xl font-bold text-amber-300">
              ₹{((data?.pendingOwnerDuesPaise ?? 0) / 100).toLocaleString('en-IN')}
            </span>
            <span className="text-[10px] text-amber-200/70 block mt-1">Unpaid owner software invoices</span>
          </div>
        </div>
      </div>

      {/* Fleet Status Summary Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Subscription Fleet Health</h3>
          <span className="text-xs text-slate-400">{data?.subscriptionCounts.total ?? 0} Total Subscriptions</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/20 p-3">
            <span className="text-[11px] text-emerald-400 block font-semibold">Active</span>
            <span className="text-xl font-bold text-white mt-1 block">{data?.subscriptionCounts.active ?? 0}</span>
          </div>
          <div className="rounded-xl border border-sky-900/60 bg-sky-950/20 p-3">
            <span className="text-[11px] text-sky-400 block font-semibold">In Trial</span>
            <span className="text-xl font-bold text-white mt-1 block">{data?.subscriptionCounts.trial ?? 0}</span>
          </div>
          <div className="rounded-xl border border-amber-900/60 bg-amber-950/20 p-3">
            <span className="text-[11px] text-amber-400 block font-semibold">Past Due</span>
            <span className="text-xl font-bold text-white mt-1 block">{data?.subscriptionCounts.pastDue ?? 0}</span>
          </div>
          <div className="rounded-xl border border-rose-900/60 bg-rose-950/20 p-3">
            <span className="text-[11px] text-rose-400 block font-semibold">Grace Period</span>
            <span className="text-xl font-bold text-white mt-1 block">{data?.subscriptionCounts.gracePeriod ?? 0}</span>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
            <span className="text-[11px] text-slate-400 block font-semibold">Suspended</span>
            <span className="text-xl font-bold text-white mt-1 block">{data?.subscriptionCounts.suspended ?? 0}</span>
          </div>
        </div>
      </div>

      {/* Two Column Section: Plan Breakdown & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Plan Revenue Breakdown */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand" />
              <span>Revenue by Plan</span>
            </h3>
          </div>
          <div className="space-y-3">
            {data?.revenueByPlan && data.revenueByPlan.length > 0 ? (
              data.revenueByPlan.map((plan) => (
                <div key={plan.planId} className="rounded-xl bg-slate-900/60 border border-slate-800 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{plan.planName}</span>
                    <span className="font-mono text-emerald-400 font-semibold">
                      ₹{(plan.totalRevenuePaise / 100).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {plan.activeSubscriptions} active subscriptions
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">No plan revenue recorded yet.</p>
            )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-950 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-400" />
              <span>Recent Subscription Payments</span>
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="pb-2.5">Payment #</th>
                  <th className="pb-2.5">PG / Tenant</th>
                  <th className="pb-2.5">Plan</th>
                  <th className="pb-2.5">Amount</th>
                  <th className="pb-2.5 text-right">Settled At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data?.recentTransactions && data.recentTransactions.length > 0 ? (
                  data.recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-900/40">
                      <td className="py-3 font-mono text-slate-300">{tx.paymentNumber}</td>
                      <td className="py-3 font-medium text-white">{tx.tenantName}</td>
                      <td className="py-3 text-slate-400">{tx.planName}</td>
                      <td className="py-3 font-bold text-emerald-400">₹{(tx.amountPaise / 100).toLocaleString('en-IN')}</td>
                      <td className="py-3 text-right text-slate-400">{new Date(tx.paidAt).toLocaleDateString('en-IN')}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No subscription payment transactions yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Revenue by PG Leaderboard Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Revenue by Customer PG</h3>
            <p className="text-xs text-slate-400">Total cumulative SaaS software license spend per tenant</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/50 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="px-5 py-3.5">PG / Tenant</th>
                <th className="px-5 py-3.5">Owner Contact</th>
                <th className="px-5 py-3.5">Current Plan</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Invoices Settled</th>
                <th className="px-5 py-3.5 text-right">Lifetime SaaS Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {data?.revenueByPg && data.revenueByPg.length > 0 ? (
                data.revenueByPg.map((pg) => (
                  <tr key={pg.tenantId} className="hover:bg-slate-900/40 transition">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-white">{pg.tenantName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">/{pg.tenantSlug}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-slate-200">{pg.ownerName}</div>
                      <div className="text-[11px] text-slate-500">{pg.ownerEmail || pg.ownerMobile || 'No contact'}</div>
                    </td>
                    <td className="px-5 py-4 text-slate-300 font-medium">{pg.planName}</td>
                    <td className="px-5 py-4">
                      <span className="rounded-md bg-slate-900 border border-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                        {pg.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-300 font-mono">{pg.paidInvoicesCount}</td>
                    <td className="px-5 py-4 text-right font-bold text-emerald-400">
                      ₹{(pg.revenuePaise / 100).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    No customer PG revenue generated yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
