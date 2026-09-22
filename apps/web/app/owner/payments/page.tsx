'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type PaymentDashboardStats = {
  totalCollected: number;
  pendingAmount: number;
  failedAmount: number;
  overdueAmount: number;
  partialCount: number;
};

type PaymentRow = {
  id: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
  residentId: string | null;
  residentName: string | null;
  amountPaise: number;
  status: string;
  method: string | null;
  provider: string | null;
  reference: string | null;
  receivedAt: string | null;
  createdAt: string;
};

type ReceiptData = {
  id: string;
  number: string;
  amountPaise: number;
  method: string | null;
  paymentDate: string;
  status: string;
  invoiceNumber: string | null;
  residentName: string | null;
  propertyName: string | null;
  paymentId: string | null;
};

export default function OwnerPaymentsPage() {
  const [stats, setStats] = useState<PaymentDashboardStats | null>(null);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [methodFilter, setMethodFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

  // Manual payment modal state
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualInvoiceId, setManualInvoiceId] = useState('');
  const [manualAmountRupees, setManualAmountRupees] = useState('');
  const [manualMethod, setManualMethod] = useState('CASH');
  const [manualReference, setManualReference] = useState('');
  const [manualNotes, setManualNotes] = useState('');
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  // Receipt modal state
  const [viewingReceipt, setViewingReceipt] = useState<ReceiptData | null>(null);
  const [receiptLoading, setReceiptLoading] = useState(false);

  const token = () => localStorage.getItem('apnaspace_access_token') ?? undefined;

  const loadStats = useCallback(async () => {
    try {
      const res = await apiFetch<PaymentDashboardStats>('/payments/stats', {
        token: token(),
      });
      if (res.success) {
        setStats(res.data);
      }
    } catch {
      // stats optional
    }
  }, []);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (statusFilter) params.set('status', statusFilter);
      if (methodFilter) params.set('method', methodFilter);
      if (searchQuery) params.set('search', searchQuery);
      if (fromDate) params.set('fromDate', fromDate);
      if (toDate) params.set('toDate', toDate);

      const res = await apiFetch<PaymentRow[]>(`/payments?${params.toString()}`, {
        token: token(),
      });
      if (res.success) {
        setPayments(res.data);
      } else {
        setError(res.error?.message ?? 'Failed to load payments');
      }
    } catch {
      setError('API unreachable');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, methodFilter, searchQuery, fromDate, toDate]);

  useEffect(() => {
    void loadStats();
    void loadPayments();
  }, [loadStats, loadPayments]);

  async function handleRecordManualPayment(e: React.FormEvent) {
    e.preventDefault();
    setManualSubmitting(true);
    setManualError(null);

    const amountPaise = Math.round(parseFloat(manualAmountRupees) * 100);
    if (isNaN(amountPaise) || amountPaise <= 0) {
      setManualError('Enter a valid payment amount greater than 0');
      setManualSubmitting(false);
      return;
    }

    try {
      const res = await apiFetch('/payments/manual', {
        method: 'POST',
        token: token(),
        body: JSON.stringify({
          invoiceId: manualInvoiceId.trim(),
          amountPaise,
          method: manualMethod,
          reference: manualReference.trim() || undefined,
          notes: manualNotes.trim() || undefined,
        }),
      });

      if (!res.success) {
        setManualError(res.error?.message ?? 'Failed to record manual payment');
        return;
      }

      setShowManualModal(false);
      setManualInvoiceId('');
      setManualAmountRupees('');
      setManualReference('');
      setManualNotes('');
      await loadStats();
      await loadPayments();
    } catch {
      setManualError('Failed to communicate with server');
    } finally {
      setManualSubmitting(false);
    }
  }

  async function handleViewReceipt(paymentId: string) {
    setReceiptLoading(true);
    try {
      const res = await apiFetch<ReceiptData>(`/payments/${paymentId}/receipt`, {
        token: token(),
      });
      if (res.success) {
        setViewingReceipt(res.data);
      } else {
        alert(res.error?.message ?? 'Receipt not found');
      }
    } catch {
      alert('Failed to load receipt');
    } finally {
      setReceiptLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Payment & Collection
          </h1>
          <p className="text-sm text-slate-500">
            Track online collections, manual payments, overdue balances, and download receipts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setManualError(null);
            setShowManualModal(true);
          }}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition"
        >
          + Record Offline Payment
        </button>
      </div>

      {/* KPI Stats Grid */}
      {stats && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Total Collected</span>
            <p className="mt-1 text-xl font-bold text-emerald-600">
              ₹{(stats.totalCollected / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Pending</span>
            <p className="mt-1 text-xl font-bold text-amber-600">
              ₹{(stats.pendingAmount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Failed</span>
            <p className="mt-1 text-xl font-bold text-rose-600">
              ₹{(stats.failedAmount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Overdue</span>
            <p className="mt-1 text-xl font-bold text-red-700">
              ₹{(stats.overdueAmount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Partial Invoices</span>
            <p className="mt-1 text-xl font-bold text-indigo-700">{stats.partialCount}</p>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm text-xs">
        <div className="flex-1 min-w-[180px]">
          <label className="block text-slate-500 mb-1">Search</label>
          <input
            type="text"
            placeholder="Resident, invoice, reference…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
          />
        </div>

        <div className="w-36">
          <label className="block text-slate-500 mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
          >
            <option value="">All Statuses</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="PENDING">PENDING</option>
            <option value="FAILED">FAILED</option>
            <option value="EXPIRED">EXPIRED</option>
            <option value="CANCELLED">CANCELLED</option>
            <option value="REFUNDED">REFUNDED</option>
            <option value="PARTIALLY_REFUNDED">PARTIALLY_REFUNDED</option>
          </select>
        </div>

        <div className="w-36">
          <label className="block text-slate-500 mb-1">Method</label>
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
          >
            <option value="">All Methods</option>
            <option value="ONLINE">ONLINE</option>
            <option value="UPI">UPI</option>
            <option value="CASH">CASH</option>
            <option value="BANK_TRANSFER">BANK_TRANSFER</option>
            <option value="OTHER">OTHER</option>
          </select>
        </div>

        <div className="w-32">
          <label className="block text-slate-500 mb-1">From Date</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
          />
        </div>

        <div className="w-32">
          <label className="block text-slate-500 mb-1">To Date</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs text-slate-900"
          />
        </div>

        {(statusFilter || methodFilter || searchQuery || fromDate || toDate) && (
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setStatusFilter('');
                setMethodFilter('');
                setSearchQuery('');
                setFromDate('');
                setToDate('');
              }}
              className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
            >
              Reset
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
          {error}
        </div>
      )}

      {/* Payments Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead className="bg-slate-50 font-semibold text-slate-700">
            <tr>
              <th className="px-4 py-3">Resident</th>
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-slate-400">
                  Loading payments…
                </td>
              </tr>
            ) : payments.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-slate-400">
                  No payment records found matching the criteria.
                </td>
              </tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70 transition">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {p.residentName ?? 'Resident'}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {p.invoiceNumber ?? '—'}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    ₹{(p.amountPaise / 100).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {p.method ?? 'ONLINE'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        p.status === 'SUCCESS'
                          ? 'bg-emerald-100 text-emerald-800'
                          : p.status === 'PENDING' || p.status === 'INITIATED'
                          ? 'bg-amber-100 text-amber-800'
                          : p.status === 'FAILED'
                          ? 'bg-rose-100 text-rose-800'
                          : p.status === 'EXPIRED'
                          ? 'bg-slate-100 text-slate-700'
                          : p.status === 'REFUNDED'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(p.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-slate-500 font-mono text-[11px]">
                    {p.reference || '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.status === 'SUCCESS' && (
                      <button
                        type="button"
                        disabled={receiptLoading}
                        onClick={() => void handleViewReceipt(p.id)}
                        className="rounded border border-indigo-200 bg-indigo-50/50 px-2 py-1 text-[11px] font-medium text-indigo-600 hover:bg-indigo-100"
                      >
                        Receipt
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Manual Payment Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Record Offline / Manual Payment
              </h2>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="text-xs text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            {manualError && (
              <div className="rounded-lg bg-red-50 p-2.5 text-xs text-red-800 border border-red-200">
                {manualError}
              </div>
            )}

            <form onSubmit={(e) => void handleRecordManualPayment(e)} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Invoice ID <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="UUID of the issued invoice"
                  value={manualInvoiceId}
                  onChange={(e) => setManualInvoiceId(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Amount (₹) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="e.g. 5000"
                  value={manualAmountRupees}
                  onChange={(e) => setManualAmountRupees(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Payment Method <span className="text-red-500">*</span>
                </label>
                <select
                  value={manualMethod}
                  onChange={(e) => setManualMethod(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900"
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI (Direct Transfer / QR)</option>
                  <option value="BANK_TRANSFER">Bank Transfer (NEFT / IMPS)</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Reference / UTR / Cheque Number
                </label>
                <input
                  type="text"
                  placeholder="Optional bank/UPI transaction reference"
                  value={manualReference}
                  onChange={(e) => setManualReference(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  placeholder="Optional notes or context"
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="flex-1 rounded-lg border border-slate-300 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={manualSubmitting}
                  className="flex-1 rounded-lg bg-indigo-600 py-2 text-xs font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                >
                  {manualSubmitting ? 'Recording…' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="text-center border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold tracking-widest text-indigo-600 uppercase">
                Official Payment Receipt
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                {viewingReceipt.propertyName ?? 'ApnaSpace PG'}
              </h2>
              <p className="text-xs text-slate-500">Receipt #{viewingReceipt.number}</p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Resident</span>
                <span className="font-medium text-slate-800">
                  {viewingReceipt.residentName ?? 'Resident'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Invoice</span>
                <span className="font-medium text-slate-800">{viewingReceipt.invoiceNumber}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Payment Date</span>
                <span className="text-slate-800">
                  {new Date(viewingReceipt.paymentDate).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Payment Method</span>
                <span className="text-slate-800">{viewingReceipt.method ?? 'ONLINE'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Status</span>
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                  {viewingReceipt.status}
                </span>
              </div>
              <div className="flex justify-between py-2 bg-slate-50 px-2 rounded-lg mt-2">
                <span className="font-semibold text-slate-700">Amount Paid</span>
                <span className="text-sm font-bold text-emerald-700">
                  ₹{(viewingReceipt.amountPaise / 100).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 rounded-lg border border-slate-300 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Print / Save
              </button>
              <button
                type="button"
                onClick={() => setViewingReceipt(null)}
                className="flex-1 rounded-lg bg-indigo-600 py-2 text-xs font-medium text-white shadow-sm hover:bg-indigo-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
