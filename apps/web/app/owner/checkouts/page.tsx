'use client';

import { useCallback, useEffect, useState } from 'react';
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

  const filteredItems = items.filter((item) => {
    const expStr = item.expectedCheckoutDate ? item.expectedCheckoutDate.slice(0, 10) : '';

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
    await loadRequests();
  }

  const formatRupees = (paise: number) => (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 });

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Checkout Management</h1>
          <p className="mt-1 text-sm text-muted">
            Manage checkout requests, preview final settlements, and release beds
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          {success}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2 text-sm">
        {(
          [
            ['ALL', 'All Requests'],
            ['PENDING', 'Pending'],
            ['APPROVED', 'Approved'],
            ['TODAY', 'Today'],
            ['TOMORROW', 'Tomorrow'],
            ['UPCOMING', 'Upcoming'],
            ['OVERDUE', 'Overdue'],
            ['COMPLETED', 'Completed'],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
              activeTab === tab
                ? 'bg-brand text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
            onClick={() => setActiveTab(tab)}
          >
            {label}
            {tab === 'PENDING' && (
              <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">
                {items.filter((i) => i.status === 'REQUESTED').length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Requests Table */}
      {loading ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-muted">
          Loading checkout requests…
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-muted">
          No checkout requests found in this view.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Resident</th>
                <th className="px-4 py-3 font-semibold">Room / Bed</th>
                <th className="px-4 py-3 font-semibold">Expected Date</th>
                <th className="px-4 py-3 font-semibold">Reason</th>
                <th className="px-4 py-3 font-semibold">Financials</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => {
                const unpaidInvoices = item.stay?.invoices?.filter(
                  (inv) => inv.status === 'ISSUED' || inv.status === 'PARTIALLY_PAID' || inv.status === 'OVERDUE',
                ) ?? [];
                const unpaidTotal = unpaidInvoices.reduce((acc, inv) => acc + (inv.totalPaise - (inv.paidPaise || 0)), 0);
                const depositPaid = item.stay?.deposits?.[0]?.amountPaise ?? item.stay?.depositPaise ?? 0;

                const isOverdue =
                  item.expectedCheckoutDate &&
                  item.expectedCheckoutDate.slice(0, 10) < todayStr &&
                  (item.status === 'REQUESTED' || item.status === 'APPROVED');

                return (
                  <tr key={item.id} className="hover:bg-slate-50/75 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {item.resident.profile?.fullName ?? 'Unnamed Resident'}
                      </div>
                      <div className="text-xs text-muted">{item.resident.mobile}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">
                        {item.stay?.property?.name ?? '—'}
                      </div>
                      <div className="text-xs text-muted">
                        Room {item.stay?.bed?.room?.number ?? '?'} · Bed {item.stay?.bed?.label ?? '?'}
                        {item.stay?.bed?.id && (
                          <a
                            href={`/owner/beds/${item.stay.bed.id}`}
                            className="ml-1.5 text-brand hover:underline"
                          >
                            (history)
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className={`font-medium ${isOverdue ? 'text-rose-600' : 'text-slate-800'}`}>
                        {new Date(item.expectedCheckoutDate).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-muted">
                        Req: {new Date(item.requestedDate).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="max-w-xs truncate text-slate-700">{item.reason ?? '—'}</div>
                      {item.comment && <div className="max-w-xs truncate text-xs text-muted">{item.comment}</div>}
                    </td>
                    <td className="px-4 py-3">
                      {unpaidTotal > 0 ? (
                        <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">
                          Due: ₹{formatRupees(unpaidTotal)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800">
                          Invoices clear
                        </span>
                      )}
                      <div className="mt-0.5 text-xs text-muted">Deposit: ₹{formatRupees(depositPaid)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          item.status === 'REQUESTED'
                            ? 'bg-amber-100 text-amber-800'
                            : item.status === 'APPROVED'
                              ? 'bg-sky-100 text-sky-800'
                              : item.status === 'COMPLETED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {item.status}
                      </span>
                      {item.status === 'REJECTED' && item.rejectReason && (
                        <div className="mt-0.5 max-w-xs truncate text-xs text-rose-700">
                          Reason: {item.rejectReason}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {item.status === 'REQUESTED' && (
                          <>
                            <button
                              type="button"
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 shadow-sm"
                              onClick={() => {
                                setApprovingItem(item);
                                setApproveNotes('');
                              }}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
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
                            className="rounded-lg bg-brand px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-hover shadow-sm"
                            onClick={() => void openCompleteModal(item)}
                          >
                            Complete Checkout
                          </button>
                        )}
                        {item.status === 'COMPLETED' && (
                          <span className="text-xs text-muted">
                            Completed {item.completedAt ? new Date(item.completedAt).toLocaleDateString() : '—'}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">Approve Checkout Request</h2>
            <p className="mt-1 text-sm text-muted">
              Approve checkout for {approvingItem.resident.profile?.fullName ?? 'Resident'} (expected on{' '}
              {new Date(approvingItem.expectedCheckoutDate).toLocaleDateString()}).
            </p>
            <label className="mt-4 block text-sm font-medium text-slate-700">
              Optional approval notes
              <textarea
                className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm"
                rows={3}
                placeholder="e.g. Approved. Keys must be handed over before 12 PM."
                value={approveNotes}
                onChange={(e) => setApproveNotes(e.target.value)}
              />
            </label>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
                onClick={() => setApprovingItem(null)}
                disabled={submittingApprove}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">Reject Checkout Request</h2>
            <p className="mt-1 text-sm text-muted">
              Rejecting this request will revert the resident and stay back to ACTIVE.
            </p>
            <label className="mt-4 block text-sm font-medium text-slate-700">
              Rejection reason <span className="text-rose-600">*</span>
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm"
                placeholder="e.g. Notice period minimum 15 days not fulfilled."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                required
              />
            </label>
            <label className="mt-3 block text-sm font-medium text-slate-700">
              Additional notes
              <textarea
                className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm"
                rows={2}
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
              />
            </label>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
                onClick={() => setRejectingItem(null)}
                disabled={submittingReject}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">Final Checkout &amp; Settlement</h2>
            <p className="mt-1 text-sm text-muted">
              Review settlement calculation before completing checkout for{' '}
              <strong className="text-slate-800">
                {completingItem.resident.profile?.fullName ?? 'Resident'}
              </strong>
              .
            </p>

            {loadingPreview ? (
              <div className="my-6 text-center text-sm text-muted">Calculating settlement preview…</div>
            ) : settlementPreview ? (
              <div className="mt-4 space-y-4 rounded-lg border border-slate-200 bg-slate-50/50 p-4 text-sm">
                <h3 className="font-semibold text-slate-900">Settlement Summary</h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="text-muted">Total Rent Invoices:</div>
                  <div className="text-right font-medium text-slate-900">
                    ₹{formatRupees(settlementPreview.totalRentDuePaise)}
                  </div>

                  <div className="text-muted">Other Charges:</div>
                  <div className="text-right font-medium text-slate-900">
                    ₹{formatRupees(settlementPreview.totalOtherChargesPaise)}
                  </div>

                  <div className="text-muted">Total Invoiced Amount:</div>
                  <div className="text-right font-semibold text-slate-900">
                    ₹{formatRupees(settlementPreview.totalInvoicePaise)}
                  </div>

                  <div className="text-muted">Total Payments Received:</div>
                  <div className="text-right font-semibold text-emerald-700">
                    ₹{formatRupees(settlementPreview.totalPaymentsPaise)}
                  </div>

                  <div className="col-span-2 my-1 border-t border-slate-200" />

                  <div className="text-muted">Security Deposit:</div>
                  <div className="text-right font-medium text-slate-900">
                    ₹{formatRupees(settlementPreview.depositAmountPaise)}
                  </div>

                  <div className="text-muted">Deposit Held/Deductions:</div>
                  <div className="text-right font-medium text-amber-700">
                    ₹{formatRupees(settlementPreview.depositHeldPaise)}
                  </div>

                  <div className="text-muted">Deposit Refundable:</div>
                  <div className="text-right font-semibold text-slate-900">
                    ₹{formatRupees(settlementPreview.depositRefundablePaise)}
                  </div>

                  <div className="col-span-2 my-1 border-t border-slate-200" />

                  <div className="text-sm font-semibold text-slate-900">Outstanding Rent/Charges:</div>
                  <div
                    className={`text-right text-sm font-semibold ${
                      settlementPreview.outstandingAmountPaise > 0 ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    ₹{formatRupees(settlementPreview.outstandingAmountPaise)}
                  </div>

                  <div className="text-sm font-semibold text-slate-900">Net Refundable to Resident:</div>
                  <div className="text-right text-sm font-semibold text-emerald-700">
                    ₹{formatRupees(settlementPreview.netRefundableToResidentPaise)}
                  </div>
                </div>

                {settlementPreview.outstandingAmountPaise > 0 && (
                  <div className="rounded-md border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900">
                    <strong>Notice:</strong> Resident has an outstanding balance of ₹
                    {formatRupees(settlementPreview.outstandingAmountPaise)}. Completing checkout will release
                    the bed to AVAILABLE, but the record will indicate the resident is not financially settled.
                  </div>
                )}
              </div>
            ) : null}

            <label className="mt-4 block text-sm font-medium text-slate-700">
              Actual checkout date &amp; time
              <input
                type="datetime-local"
                className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm"
                value={actualCheckoutAt}
                onChange={(e) => setActualCheckoutAt(e.target.value)}
              />
            </label>

            <label className="mt-3 block text-sm font-medium text-slate-700">
              Completion notes
              <textarea
                className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm"
                rows={2}
                placeholder="e.g. Room inspected, keys returned, meter reading noted."
                value={completeNotes}
                onChange={(e) => setCompleteNotes(e.target.value)}
              />
            </label>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
                onClick={() => setCompletingItem(null)}
                disabled={submittingComplete}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover disabled:opacity-60 shadow-sm"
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
