'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  Search,
  Filter,
  ShieldAlert,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  MoreVertical,
  X,
  Building2,
  Calendar,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type SubscriptionItem = {
  id: string;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  ownerName: string;
  ownerEmail?: string;
  ownerMobile?: string;
  planId: string;
  planName: string;
  billingCycle: 'MONTHLY' | 'ANNUAL';
  status: 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'GRACE_PERIOD' | 'SUSPENDED' | 'CANCELLED' | 'EXPIRED';
  trialEndsAt: string | null;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  gracePeriodEnd: string | null;
  cancelledAt: string | null;
  unpaidBalancePaise: number;
};

export default function AdminSubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  // Manual Action Modal
  const [selectedSub, setSelectedSub] = useState<SubscriptionItem | null>(null);
  const [actionType, setActionType] = useState<'EXTEND_TRIAL' | 'FORCE_ACTIVATE' | 'SUSPEND' | 'REACTIVATE' | 'CANCEL' | 'CHANGE_PLAN'>('EXTEND_TRIAL');
  const [extensionDays, setExtensionDays] = useState(14);
  const [newPlanId, setNewPlanId] = useState('');
  const [actionReason, setActionReason] = useState('');
  const [actionSubmitting, setActionSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Plans list for change plan dropdown
  const [plans, setPlans] = useState<Array<{ id: string; name: string }>>([]);

  const token = () => (typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') ?? undefined : undefined);

  const fetchSubscriptions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams({
        page: String(page),
        limit: '15',
      });
      if (statusFilter) q.set('status', statusFilter);
      if (searchQuery) q.set('search', searchQuery);

      const res = await apiFetch<SubscriptionItem[]>(`/platform/subscriptions?${q}`, { token: token() });
      if (!res.success) {
        setError(res.error?.message || 'Failed to fetch subscriptions fleet');
      } else {
        setSubscriptions(res.data);
        setTotal(res.meta?.total || res.data.length);
      }
    } catch {
      setError('Unable to load fleet subscriptions');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, searchQuery]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  // Load plans for override dropdown
  useEffect(() => {
    apiFetch<any[]>('/platform/plans', { token: token() })
      .then((res) => {
        if (res.success) {
          setPlans(res.data.map((p: any) => ({ id: p.id, name: p.name })));
          if (res.data[0]) setNewPlanId(res.data[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const handleExecuteAction = async () => {
    if (!selectedSub) return;
    setActionSubmitting(true);
    setActionError(null);
    try {
      const res = await apiFetch<any>(`/platform/subscriptions/${selectedSub.id}/manual-action`, {
        method: 'POST',
        body: JSON.stringify({
          action: actionType,
          extensionDays: actionType === 'EXTEND_TRIAL' ? Number(extensionDays) : undefined,
          targetPlanId: actionType === 'CHANGE_PLAN' ? newPlanId : undefined,
          reason: actionReason || undefined,
        }),
        token: token(),
      });

      if (res.success) {
        setSelectedSub(null);
        fetchSubscriptions();
      } else {
        setActionError(res.error?.message || 'Failed to execute manual override');
      }
    } catch {
      setActionError('Error processing request');
    } finally {
      setActionSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return <span className="inline-flex items-center gap-1 rounded-md bg-emerald-950/60 text-emerald-400 border border-emerald-800 px-2 py-0.5 text-[11px] font-semibold"><CheckCircle2 className="w-3 h-3" /> ACTIVE</span>;
      case 'TRIAL':
        return <span className="inline-flex items-center gap-1 rounded-md bg-sky-950/60 text-sky-400 border border-sky-800 px-2 py-0.5 text-[11px] font-semibold"><Clock className="w-3 h-3" /> TRIAL</span>;
      case 'PAST_DUE':
        return <span className="inline-flex items-center gap-1 rounded-md bg-amber-950/60 text-amber-400 border border-amber-800 px-2 py-0.5 text-[11px] font-semibold"><AlertTriangle className="w-3 h-3" /> PAST DUE</span>;
      case 'GRACE_PERIOD':
        return <span className="inline-flex items-center gap-1 rounded-md bg-rose-950/60 text-rose-400 border border-rose-800 px-2 py-0.5 text-[11px] font-semibold"><ShieldAlert className="w-3 h-3" /> GRACE PERIOD</span>;
      case 'SUSPENDED':
        return <span className="inline-flex items-center gap-1 rounded-md bg-rose-900 text-rose-100 border border-rose-700 px-2 py-0.5 text-[11px] font-semibold"><XCircle className="w-3 h-3" /> SUSPENDED</span>;
      case 'CANCELLED':
        return <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 text-slate-400 border border-slate-700 px-2 py-0.5 text-[11px] font-semibold">CANCELLED</span>;
      default:
        return <span className="inline-flex items-center rounded-md bg-slate-800 text-slate-400 px-2 py-0.5 text-[11px] font-semibold">{status}</span>;
    }
  };

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand">Platform Subscriptions</span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Fleet SaaS Subscriptions</h1>
          <p className="mt-1 text-xs text-slate-400">
            Real-time commercial status, lifecycle enforcement, and manual operational overrides across all customer PGs.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/admin/revenue"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-800 border border-slate-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-700 transition"
          >
            <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
            <span>Revenue Analytics</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-800 bg-rose-950/40 p-4 text-xs font-medium text-rose-300 flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by PG name, slug, or owner email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 pl-10 pr-4 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:border-brand focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-xs text-slate-300 focus:border-brand focus:outline-hidden"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="TRIAL">Trial</option>
            <option value="PAST_DUE">Past Due</option>
            <option value="GRACE_PERIOD">Grace Period</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="EXPIRED">Expired</option>
          </select>
        </div>
      </div>

      {/* Fleet Subscriptions Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/50 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="px-5 py-3.5">PG / Tenant</th>
                <th className="px-5 py-3.5">Owner Details</th>
                <th className="px-5 py-3.5">Plan & Cycle</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Period / Trial Ends</th>
                <th className="px-5 py-3.5">Unpaid Dues</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                [...Array(6)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={7} className="px-5 py-4 h-12 bg-slate-900/20" />
                  </tr>
                ))
              ) : subscriptions.length > 0 ? (
                subscriptions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-900/40 transition">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-white">{sub.tenantName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">/{sub.tenantSlug}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-slate-200">{sub.ownerName}</div>
                      <div className="text-[11px] text-slate-500">{sub.ownerEmail || sub.ownerMobile || 'No contact'}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-200">{sub.planName}</div>
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider">{sub.billingCycle}</div>
                    </td>
                    <td className="px-5 py-4">
                      {getStatusBadge(sub.status)}
                    </td>
                    <td className="px-5 py-4 text-slate-400">
                      {sub.status === 'TRIAL' && sub.trialEndsAt ? (
                        <span>{new Date(sub.trialEndsAt).toLocaleDateString('en-IN')}</span>
                      ) : sub.currentPeriodEnd ? (
                        <span>{new Date(sub.currentPeriodEnd).toLocaleDateString('en-IN')}</span>
                      ) : (
                        'N/A'
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {sub.unpaidBalancePaise > 0 ? (
                        <span className="font-semibold text-rose-400">
                          ₹{(sub.unpaidBalancePaise / 100).toLocaleString('en-IN')}
                        </span>
                      ) : (
                        <span className="text-slate-500">₹0</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedSub(sub);
                          setActionType('EXTEND_TRIAL');
                          setActionReason('');
                          setActionError(null);
                        }}
                        className="rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white transition"
                      >
                        Override / Actions
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-500 text-xs">
                    No subscriptions matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Override Action Modal */}
      {selectedSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl text-slate-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2 font-bold text-white">
                <Sparkles className="w-5 h-5 text-brand" />
                <span>Super Admin Subscription Action</span>
              </div>
              <button
                onClick={() => setSelectedSub(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="pt-4 space-y-4 text-xs">
              <div className="rounded-xl bg-slate-950 p-3 border border-slate-800 space-y-1">
                <div className="text-slate-400">Target PG: <strong className="text-white">{selectedSub.tenantName}</strong> ({selectedSub.tenantSlug})</div>
                <div className="text-slate-400">Current Plan: <strong className="text-white">{selectedSub.planName}</strong> ({selectedSub.status})</div>
              </div>

              {actionError && (
                <div className="rounded-xl border border-rose-800 bg-rose-950/60 p-3 text-rose-300">
                  {actionError}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">Select Action</label>
                <select
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-200 focus:border-brand focus:outline-hidden"
                >
                  <option value="EXTEND_TRIAL">Extend Free Trial Days</option>
                  <option value="FORCE_ACTIVATE">Force Activate (Waive Payment)</option>
                  <option value="CHANGE_PLAN">Change Plan Override</option>
                  <option value="SUSPEND">Manually Suspend Account</option>
                  <option value="REACTIVATE">Reactivate Suspended Account</option>
                  <option value="CANCEL">Cancel Subscription</option>
                </select>
              </div>

              {actionType === 'EXTEND_TRIAL' && (
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-300">Extend Trial By (Days)</label>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={extensionDays}
                    onChange={(e) => setExtensionDays(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-200 focus:border-brand focus:outline-hidden"
                  />
                </div>
              )}

              {actionType === 'CHANGE_PLAN' && (
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-300">Select New Plan Tier</label>
                  <select
                    value={newPlanId}
                    onChange={(e) => setNewPlanId(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-200 focus:border-brand focus:outline-hidden"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">Reason / Audit Trail Note</label>
                <input
                  type="text"
                  placeholder="e.g. VIP onboarding customer courtesy trial extension"
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-200 focus:border-brand focus:outline-hidden"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSub(null)}
                  className="rounded-xl px-4 py-2 text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteAction}
                  disabled={actionSubmitting}
                  className="rounded-xl bg-brand px-5 py-2 font-semibold text-white shadow-md hover:bg-brand/90 transition disabled:opacity-50"
                >
                  {actionSubmitting ? 'Executing...' : 'Apply Override'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
