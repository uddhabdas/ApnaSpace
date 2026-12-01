'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  LogOut,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Calendar,
  User,
  Bed,
  FileText,
  RefreshCw,
  X,
  ShieldAlert,
  Search,
  Check,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type CheckoutRequestItem = {
  id: string;
  status: 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED' | 'SETTLED' | 'COMPLETED';
  requestedDate: string;
  expectedCheckoutDate: string;
  reason: string | null;
  comment: string | null;
  rejectReason?: string | null;
  approvedAt?: string | null;
  rejectedAt?: string | null;
  completedAt?: string | null;
  resident: {
    id: string;
    mobile: string;
    profile: { fullName: string | null } | null;
  };
  stay: {
    id: string;
    rentPaise: number;
    depositPaise: number;
    status: string;
    checkInDate: string | null;
    actualCheckout: string | null;
    property?: { name: string } | null;
    bed?: {
      id: string;
      label: string;
      room?: {
        number: string;
        floor?: { name: string; building?: { name: string } } | null;
      } | null;
    } | null;
    invoices?: Array<{
      id: string;
      number: string;
      status: string;
      totalPaise: number;
      paidPaise: number;
    }>;
    deposits?: Array<{
      id: string;
      amountPaise: number;
      heldPaise: number;
      refundedPaise: number;
    }>;
    finalSettlement?: SettlementData | null;
  };
};

type SettlementData = {
  totalRentDuePaise: number;
  totalOtherChargesPaise: number;
  totalInvoicePaise: number;
  totalPaymentsPaise: number;
  depositAmountPaise: number;
  depositHeldPaise: number;
  depositRefundablePaise: number;
  depositRefundedPaise: number;
  outstandingAmountPaise: number;
  refundDueAmountPaise: number;
  netPayableByResidentPaise: number;
  netRefundableToResidentPaise: number;
};

type FilterTab = 'ALL' | 'PENDING' | 'APPROVED' | 'TODAY' | 'TOMORROW' | 'UPCOMING' | 'OVERDUE' | 'COMPLETED';

export default function CheckoutsManagementPage() {
  const [items, setItems] = useState<CheckoutRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [approvingItem, setApprovingItem] = useState<CheckoutRequestItem | null>(null);
  const [approveNotes, setApproveNotes] = useState('');
  const [submittingApprove, setSubmittingApprove] = useState(false);

  const [rejectingItem, setRejectingItem] = useState<CheckoutRequestItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectNotes, setRejectNotes] = useState('');
  const [submittingReject, setSubmittingReject] = useState(false);

  const [completingItem, setCompletingItem] = useState<CheckoutRequestItem | null>(null);
  const [settlementPreview, setSettlementPreview] = useState<SettlementData | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [actualCheckoutAt, setActualCheckoutAt] = useState('');
  const [completeNotes, setCompleteNotes] = useState('');
  const [submittingComplete, setSubmittingComplete] = useState(false);

  const token = () => localStorage.getItem('apnaspace_access_token') ?? undefined;

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<CheckoutRequestItem[]>('/checkout-requests?limit=100', {
        token: token(),
      });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load checkout requests');
        return;
      }
      setItems(res.data);
    } catch {
      setError('API unreachable');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  // Tab filtering logic
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const expStr = item.expectedCheckoutDate ? item.expectedCheckoutDate.slice(0, 10) : '';
      const nameMatch =
        (item.resident.profile?.fullName ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.resident.mobile.includes(searchQuery) ||
        (item.stay?.bed?.room?.number ?? '').includes(searchQuery);

      if (!nameMatch) return false;

      switch (activeTab) {
        case 'PENDING':
          return item.status === 'REQUESTED';
        case 'APPROVED':
          return item.status === 'APPROVED';
        case 'TODAY':
          return expStr === todayStr && (item.status === 'REQUESTED' || item.status === 'APPROVED');
        case 'TOMORROW':
          return expStr === tomorrowStr && (item.status === 'REQUESTED' || item.status === 'APPROVED');
        case 'UPCOMING':
          return expStr > tomorrowStr && (item.status === 'REQUESTED' || item.status === 'APPROVED');
        case 'OVERDUE':
          return expStr < todayStr && (item.status === 'REQUESTED' || item.status === 'APPROVED');
        case 'COMPLETED':
          return item.status === 'COMPLETED';
        case 'ALL':
        default:
          return true;
      }
    });
  }, [items, activeTab, searchQuery, todayStr, tomorrowStr]);

  // Action handlers
  async function handleApprove() {
    if (!approvingItem) return;
    setSubmittingApprove(true);
    setError(null);
    setSuccess(null);
    const res = await apiFetch(`/checkout-requests/${approvingItem.id}/approve`, {
      method: 'POST',
      token: token(),
      body: JSON.stringify({ notes: approveNotes.trim() || undefined }),
    });
    setSubmittingApprove(false);
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to approve checkout request');
      return;
    }
    setApprovingItem(null);
    setApproveNotes('');
    setSuccess('Checkout request approved successfully');
    setTimeout(() => setSuccess(null), 4000);
    await loadRequests();
  }

  async function handleReject() {
    if (!rejectingItem || !rejectReason.trim()) return;
    setSubmittingReject(true);
    setError(null);
    setSuccess(null);
    const res = await apiFetch(`/checkout-requests/${rejectingItem.id}/reject`, {
      method: 'POST',
      token: token(),
      body: JSON.stringify({
        rejectReason: rejectReason.trim(),
        notes: rejectNotes.trim() || undefined,
      }),
    });
    setSubmittingReject(false);
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to reject checkout request');
      return;
    }
    setRejectingItem(null);
    setRejectReason('');
    setRejectNotes('');
    setSuccess('Checkout request rejected. Resident stay reverted to ACTIVE.');
    setTimeout(() => setSuccess(null), 4000);
    await loadRequests();
  }

  async function openCompleteModal(item: CheckoutRequestItem) {
    setCompletingItem(item);
    setSettlementPreview(null);
    setCompleteNotes('');
    setActualCheckoutAt(new Date().toISOString().slice(0, 16));
    setLoadingPreview(true);
    const res = await apiFetch<SettlementData>(`/checkout-requests/${item.id}/settlement/preview`, {
      token: token(),
    });
    setLoadingPreview(false);
    if (res.success) {
      setSettlementPreview(res.data);
    }
  }

  async function handleComplete() {
    if (!completingItem) return;
    setSubmittingComplete(true);
    setError(null);
    setSuccess(null);
    const res = await apiFetch(`/checkout-requests/${completingItem.id}/complete`, {
      method: 'POST',
      token: token(),
      body: JSON.stringify({
        actualCheckoutAt: actualCheckoutAt ? new Date(actualCheckoutAt).toISOString() : undefined,
        notes: completeNotes.trim() || undefined,
      }),
    });
    setSubmittingComplete(false);
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to complete checkout');
      return;
    }
    setCompletingItem(null);
    setSettlementPreview(null);
    setSuccess('Checkout completed successfully. Bed released to AVAILABLE.');
    setTimeout(() => setSuccess(null), 4000);
    await loadRequests();
  }

  const formatRupees = (paise: number) => (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 });

  // Counts for tabs and KPIs
  const pendingCount = items.filter((i) => i.status === 'REQUESTED').length;
  const approvedCount = items.filter((i) => i.status === 'APPROVED').length;
  const todayCount = items.filter(
    (i) => (i.status === 'REQUESTED' || i.status === 'APPROVED') && i.expectedCheckoutDate?.slice(0, 10) === todayStr,
  ).length;
  const completedCount = items.filter((i) => i.status === 'COMPLETED').length;

  return (
    <main className="space-y-6 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Checkout Management</h1>
            {pendingCount > 0 && (
              <span className="rounded-full bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                {pendingCount} Pending
              </span>
            )}
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Process checkout notices, preview automated financial settlements, and release inventory
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadRequests()}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition border border-slate-200 bg-white"
            title="Refresh checkout requests"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Toast Feedback */}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900 flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess(null)} className="text-emerald-500 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-subtle hover:border-blue-300 transition group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Requests</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <LogOut className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{items.length}</span>
            <span className="text-xs text-slate-400 font-medium">all time</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">Residents departure log</div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 shadow-subtle hover:border-amber-300 transition group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Pending Review</span>
            <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-900">{pendingCount}</span>
            <span className="text-xs text-amber-700 font-medium">requires action</span>
          </div>
          <div className="mt-2 text-[11px] text-amber-700">Awaiting owner approval</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-subtle hover:border-indigo-300 transition group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Scheduled Today</span>
            <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{todayCount}</span>
            <span className="text-xs text-slate-400 font-medium">checkouts</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">Due for key handover today</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-subtle hover:border-emerald-300 transition group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Beds Released</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-600">{completedCount}</span>
            <span className="text-xs text-slate-400 font-medium">settled</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">Returned to available inventory</div>
        </div>
      </div>

      {/* Search & Tabs Toolbar */}
      <div className="space-y-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-subtle">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none text-xs">
            {(
              [
                ['ALL', 'All', items.length],
                ['PENDING', 'Pending', pendingCount],
                ['APPROVED', 'Approved', approvedCount],
                ['TODAY', 'Today', todayCount],
                ['TOMORROW', 'Tomorrow', null],
                ['UPCOMING', 'Upcoming', null],
                ['OVERDUE', 'Overdue', null],
                ['COMPLETED', 'Completed', completedCount],
              ] as const
            ).map(([tab, label, count]) => (
              <button
                key={tab}
                type="button"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition ${
                  activeTab === tab
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
                onClick={() => setActiveTab(tab)}
              >
                <span>{label}</span>
                {count !== null && count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      activeTab === tab ? 'bg-white/20 text-white' : 'bg-white text-slate-700'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search resident or room..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Requests Table */}
      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
          Loading checkout requests…
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center">
          <LogOut className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="font-bold text-slate-700 text-sm">No checkout requests in this view</p>
          <p className="text-xs text-slate-400 mt-0.5">
            Residents who submit departure notices via their mobile app will show up here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-subtle">
          <table className="min-w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold">
              <tr>
                <th className="px-5 py-3.5">Resident</th>
                <th className="px-4 py-3.5">Room &amp; Bed</th>
                <th className="px-4 py-3.5">Scheduled Date</th>
                <th className="px-4 py-3.5">Reason &amp; Note</th>
                <th className="px-4 py-3.5">Financial Summary</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => {
                const unpaidInvoices =
                  item.stay?.invoices?.filter(
                    (inv) => inv.status === 'ISSUED' || inv.status === 'PARTIALLY_PAID' || inv.status === 'OVERDUE',
                  ) ?? [];
                const unpaidTotal = unpaidInvoices.reduce(
                  (acc, inv) => acc + (inv.totalPaise - (inv.paidPaise || 0)),
                  0,
                );
                const depositPaid = item.stay?.deposits?.[0]?.amountPaise ?? item.stay?.depositPaise ?? 0;

                const isOverdue =
                  item.expectedCheckoutDate &&
                  item.expectedCheckoutDate.slice(0, 10) < todayStr &&
                  (item.status === 'REQUESTED' || item.status === 'APPROVED');

                const residentName = item.resident.profile?.fullName ?? 'Resident';
                const initial = residentName.charAt(0).toUpperCase() || 'R';

                return (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                          {initial}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{residentName}</div>
                          <div className="text-[11px] text-slate-400">{item.resident.mobile}</div>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="font-semibold text-slate-800">
                        {item.stay?.property?.name ?? 'Main Branch'}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                        <span className="font-medium">Room {item.stay?.bed?.room?.number ?? '?'}</span>
                        <span>·</span>
                        <span className="font-bold text-blue-600">Bed {item.stay?.bed?.label ?? '?'}</span>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className={`font-bold ${isOverdue ? 'text-rose-600' : 'text-slate-800'}`}>
                        {new Date(item.expectedCheckoutDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Notice: {new Date(item.requestedDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="max-w-xs truncate font-medium text-slate-700">{item.reason ?? 'Relocating'}</div>
                      {item.comment && <div className="max-w-xs truncate text-[11px] text-slate-400">{item.comment}</div>}
                    </td>

                    <td className="px-4 py-4">
                      {unpaidTotal > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          Due: ₹{formatRupees(unpaidTotal)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <Check className="w-3 h-3" />
                          Rent Clear
                        </span>
                      )}
                      <div className="text-[10px] text-slate-400 mt-1">Deposit: ₹{formatRupees(depositPaid)}</div>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          item.status === 'REQUESTED'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : item.status === 'APPROVED'
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : item.status === 'COMPLETED'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {item.status}
                      </span>
                      {item.status === 'REJECTED' && item.rejectReason && (
                        <div className="mt-1 max-w-xs truncate text-[10px] text-rose-700">
                          {item.rejectReason}
                        </div>
                      )}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {item.status === 'REQUESTED' && (
                          <>
                            <button
                              type="button"
                              className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 shadow-xs transition"
                              onClick={() => {
                                setApprovingItem(item);
                                setApproveNotes('');
                              }}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="rounded-xl border border-rose-200 bg-rose-50/50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                              onClick={() => {
                                setRejectingItem(item);
                                setRejectReason('');
                                setRejectNotes('');
                              }}
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {(item.status === 'REQUESTED' || item.status === 'APPROVED') && (
                          <button
                            type="button"
                            className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-500 shadow-xs transition"
                            onClick={() => void openCompleteModal(item)}
                          >
                            Complete Checkout
                          </button>
                        )}

                        {item.status === 'COMPLETED' && (
                          <span className="text-[11px] font-semibold text-slate-400">
                            Settled {item.completedAt ? new Date(item.completedAt).toLocaleDateString() : '—'}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Approve Modal */}
      {approvingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setApprovingItem(null)} />
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Approve Checkout Notice</h3>
              </div>
              <button onClick={() => setApprovingItem(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Confirm departure date of{' '}
              <strong className="text-slate-900 font-semibold">
                {new Date(approvingItem.expectedCheckoutDate).toLocaleDateString()}
              </strong>{' '}
              for {approvingItem.resident.profile?.fullName ?? 'Resident'}.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Approval Notes / Handover Instructions (Optional)
              </label>
              <textarea
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                rows={3}
                placeholder="e.g. Approved. Keys & AC remote must be handed over before 12 PM."
                value={approveNotes}
                onChange={(e) => setApproveNotes(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                onClick={() => setApprovingItem(null)}
                disabled={submittingApprove}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition shadow-sm disabled:opacity-75"
                onClick={() => void handleApprove()}
                disabled={submittingApprove}
              >
                {submittingApprove ? 'Approving…' : 'Confirm Approval'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setRejectingItem(null)} />
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                  <XCircle className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Reject Checkout Request</h3>
              </div>
              <button onClick={() => setRejectingItem(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Rejecting this request will keep the resident stay active and preserve bed occupancy.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rejection Reason <span className="text-rose-600">*</span>
              </label>
              <input
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-rose-600/20 focus:border-rose-600"
                placeholder="e.g. Notice period minimum 15 days not fulfilled."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Additional Notes
              </label>
              <textarea
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                rows={2}
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                onClick={() => setRejectingItem(null)}
                disabled={submittingReject}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition shadow-sm disabled:opacity-75"
                onClick={() => void handleReject()}
                disabled={submittingReject || !rejectReason.trim()}
              >
                {submittingReject ? 'Rejecting…' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Complete Checkout & Settlement Preview Modal */}
      {completingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setCompletingItem(null)} />
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Final Checkout &amp; Settlement</h3>
                  <p className="text-[11px] text-slate-500">
                    {completingItem.resident.profile?.fullName ?? 'Resident'} (Room {completingItem.stay?.bed?.room?.number ?? '?'})
                  </p>
                </div>
              </div>
              <button onClick={() => setCompletingItem(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingPreview ? (
              <div className="my-8 text-center text-xs font-medium text-slate-400">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
                Calculating automated final settlement preview…
              </div>
            ) : settlementPreview ? (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-xs">
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">Financial Breakdown</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="text-slate-500">Rent Invoices:</div>
                  <div className="text-right font-semibold text-slate-900">
                    ₹{formatRupees(settlementPreview.totalRentDuePaise)}
                  </div>

                  <div className="text-slate-500">Other Charges:</div>
                  <div className="text-right font-semibold text-slate-900">
                    ₹{formatRupees(settlementPreview.totalOtherChargesPaise)}
                  </div>

                  <div className="text-slate-500">Total Billed:</div>
                  <div className="text-right font-bold text-slate-900">
                    ₹{formatRupees(settlementPreview.totalInvoicePaise)}
                  </div>

                  <div className="text-slate-500">Payments Received:</div>
                  <div className="text-right font-bold text-emerald-600">
                    ₹{formatRupees(settlementPreview.totalPaymentsPaise)}
                  </div>

                  <div className="col-span-2 my-1 border-t border-slate-200" />

                  <div className="text-slate-500">Security Deposit:</div>
                  <div className="text-right font-semibold text-slate-900">
                    ₹{formatRupees(settlementPreview.depositAmountPaise)}
                  </div>

                  <div className="text-slate-500">Deductions / Damages:</div>
                  <div className="text-right font-semibold text-amber-700">
                    ₹{formatRupees(settlementPreview.depositHeldPaise)}
                  </div>

                  <div className="col-span-2 my-1 border-t border-slate-200" />

                  <div className="font-bold text-slate-900">Outstanding Balance:</div>
                  <div
                    className={`text-right font-black ${
                      settlementPreview.outstandingAmountPaise > 0 ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    ₹{formatRupees(settlementPreview.outstandingAmountPaise)}
                  </div>

                  <div className="font-bold text-slate-900">Net Refundable Deposit:</div>
                  <div className="text-right font-black text-emerald-600">
                    ₹{formatRupees(settlementPreview.netRefundableToResidentPaise)}
                  </div>
                </div>

                {settlementPreview.outstandingAmountPaise > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      Resident has an unpaid balance of ₹{formatRupees(settlementPreview.outstandingAmountPaise)}. Bed will be released to AVAILABLE inventory.
                    </span>
                  </div>
                )}
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Actual Departure Timestamp
              </label>
              <input
                type="datetime-local"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                value={actualCheckoutAt}
                onChange={(e) => setActualCheckoutAt(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Handover &amp; Inspection Notes
              </label>
              <textarea
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                rows={2}
                placeholder="e.g. Keys handed over, AC remote checked, room clean."
                value={completeNotes}
                onChange={(e) => setCompleteNotes(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                onClick={() => setCompletingItem(null)}
                disabled={submittingComplete}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition shadow-sm disabled:opacity-75"
                onClick={() => void handleComplete()}
                disabled={submittingComplete || loadingPreview}
              >
                {submittingComplete ? 'Completing…' : 'Complete Checkout & Release Bed'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
