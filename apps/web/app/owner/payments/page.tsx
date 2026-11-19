'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CreditCard,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Receipt,
  Printer,
  X,
  AlertCircle,
  TrendingUp,
  Wallet,
  Calendar,
  Building2,
} from 'lucide-react';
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
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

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

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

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
      showToast('Offline payment recorded successfully!', 'success');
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
        showToast(res.error?.message ?? 'Receipt not found', 'error');
      }
    } catch {
      showToast('Failed to load receipt', 'error');
    } finally {
      setReceiptLoading(false);
    }
  }

  return (
    <main className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Payments &amp; Collections</h1>
            <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold">
              {payments.length} Records
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Track online collections, manual payments, overdue rent balances, and generate instant receipts
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void loadStats();
              void loadPayments();
            }}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition border border-slate-200 bg-white"
            title="Refresh payments"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              setManualError(null);
              setShowManualModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Record Offline Payment</span>
          </button>
        </div>
      </div>

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs flex items-center justify-between gap-2 shadow-xs ${
            toastMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            )}
            <span>{toastMessage.text}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-subtle hover:border-emerald-300 transition group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Collected</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 text-xl font-black text-emerald-600">
            ₹{stats ? (stats.totalCollected / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 }) : '0.00'}
          </p>
          <span className="text-[10px] text-slate-400 font-medium">Reconciled inflow</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-subtle hover:border-amber-300 transition group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Pending</span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 text-xl font-black text-amber-600">
            ₹{stats ? (stats.pendingAmount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 }) : '0.00'}
          </p>
          <span className="text-[10px] text-slate-400 font-medium">Processing / In flight</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-subtle hover:border-rose-300 transition group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Failed</span>
            <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 text-xl font-black text-rose-600">
            ₹{stats ? (stats.failedAmount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 }) : '0.00'}
          </p>
          <span className="text-[10px] text-slate-400 font-medium">Requires retry</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-subtle hover:border-purple-300 transition group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Overdue Invoices</span>
            <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 text-xl font-black text-purple-700">
            ₹{stats ? (stats.overdueAmount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 }) : '0.00'}
          </p>
          <span className="text-[10px] text-slate-400 font-medium">Past due date</span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-subtle hover:border-blue-300 transition group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Partial Invoices</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 text-xl font-black text-blue-600">{stats ? stats.partialCount : 0}</p>
          <span className="text-[10px] text-slate-400 font-medium">Split paid</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-subtle text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search resident, invoice, or UTR..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
        >
          <option value="">All Statuses</option>
          <option value="SUCCESS">Success</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
        </select>

        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
        >
          <option value="">All Payment Modes</option>
          <option value="UPI">UPI / QR</option>
          <option value="CASH">Cash</option>
          <option value="BANK_TRANSFER">Bank Transfer</option>
          <option value="CARD">Card</option>
          <option value="OTHER">Other</option>
        </select>

        {(statusFilter || methodFilter || searchQuery || fromDate || toDate) && (
          <button
            type="button"
            onClick={() => {
              setStatusFilter('');
              setMethodFilter('');
              setSearchQuery('');
              setFromDate('');
              setToDate('');
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 transition"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Error state */}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Payments Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-subtle">
        <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
          <thead className="bg-slate-50 font-bold text-slate-600">
            <tr>
              <th className="px-5 py-3.5">Resident</th>
              <th className="px-4 py-3.5">Invoice #</th>
              <th className="px-4 py-3.5">Amount</th>
              <th className="px-4 py-3.5">Payment Mode</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Received Date</th>
              <th className="px-4 py-3.5">Reference / UTR</th>
              <th className="px-5 py-3.5 text-right">Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={8} className="p-12 text-center text-xs text-slate-400">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
                  Loading payment logs…
                </td>
              </tr>
            ) : payments.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-12 text-center text-slate-400">
                  <CreditCard className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="font-bold text-slate-700 text-sm">No payment records found</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Try adjusting your filters or record an offline cash / UPI payment.
                  </p>
                </td>
              </tr>
            ) : (
              payments.map((p) => {
                const residentName = p.residentName ?? 'Resident';
                const initial = residentName.charAt(0).toUpperCase() || 'R';

                return (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                          {initial}
                        </div>
                        <span className="font-bold text-slate-900">{residentName}</span>
                      </div>
                    </td>

                    <td className="px-4 py-4 font-mono font-medium text-slate-700">
                      {p.invoiceNumber ?? '—'}
                    </td>

                    <td className="px-4 py-4 font-black text-slate-900 text-sm">
                      ₹{(p.amountPaise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>

                    <td className="px-4 py-4">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                        {p.method ?? 'ONLINE'}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          p.status === 'SUCCESS'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : p.status === 'PENDING' || p.status === 'INITIATED'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : p.status === 'FAILED'
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-slate-500 font-medium">
                      {new Date(p.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>

                    <td className="px-4 py-4 text-slate-500 font-mono text-[11px]">
                      {p.reference || '—'}
                    </td>

                    <td className="px-5 py-4 text-right">
                      {p.status === 'SUCCESS' && (
                        <button
                          type="button"
                          disabled={receiptLoading}
                          onClick={() => void handleViewReceipt(p.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50/60 px-2.5 py-1 text-xs font-bold text-blue-600 hover:bg-blue-100 transition shadow-2xs"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>Receipt</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Manual Payment Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setShowManualModal(false)} />
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Record Offline Payment</h3>
                  <p className="text-[11px] text-slate-500">Log cash, direct UPI, or bank transfer</p>
                </div>
              </div>
              <button
                onClick={() => setShowManualModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {manualError && (
              <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800 border border-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{manualError}</span>
              </div>
            )}

            <form onSubmit={(e) => void handleRecordManualPayment(e)} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Invoice ID <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="UUID of the issued invoice"
                  value={manualInvoiceId}
                  onChange={(e) => setManualInvoiceId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Amount (₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="e.g. 5000"
                  value={manualAmountRupees}
                  onChange={(e) => setManualAmountRupees(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Payment Method <span className="text-rose-500">*</span>
                </label>
                <select
                  value={manualMethod}
                  onChange={(e) => setManualMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI (Direct Transfer / QR)</option>
                  <option value="BANK_TRANSFER">Bank Transfer (NEFT / IMPS)</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Reference / UTR / Cheque Number
                </label>
                <input
                  type="text"
                  placeholder="Optional bank/UPI transaction reference"
                  value={manualReference}
                  onChange={(e) => setManualReference(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  placeholder="Optional notes or context"
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="flex-1 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={manualSubmitting}
                  className="flex-1 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition shadow-sm disabled:opacity-75"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setViewingReceipt(null)} />
          <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl z-10 space-y-4">
            <div className="text-center border-b border-slate-100 pb-3">
              <span className="text-[10px] font-black tracking-widest text-blue-600 uppercase">
                Official Payment Receipt
              </span>
              <h3 className="text-lg font-black text-slate-900 mt-1">
                {viewingReceipt.propertyName ?? 'ApnaSpace PG'}
              </h3>
              <p className="text-xs text-slate-500 font-mono">Receipt #{viewingReceipt.number}</p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Resident</span>
                <span className="font-bold text-slate-900">
                  {viewingReceipt.residentName ?? 'Resident'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Invoice</span>
                <span className="font-mono font-medium text-slate-800">{viewingReceipt.invoiceNumber}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Payment Date</span>
                <span className="text-slate-800 font-medium">
                  {new Date(viewingReceipt.paymentDate).toLocaleString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Payment Method</span>
                <span className="text-slate-800 font-bold">{viewingReceipt.method ?? 'ONLINE'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Status</span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                  {viewingReceipt.status}
                </span>
              </div>
              <div className="flex justify-between items-center py-2.5 bg-slate-50 px-3 rounded-2xl mt-2 border border-slate-100">
                <span className="font-bold text-slate-700">Amount Paid</span>
                <span className="text-base font-black text-emerald-600">
                  ₹{(viewingReceipt.amountPaise / 100).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition border border-slate-200"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingReceipt(null)}
                className="flex-1 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
