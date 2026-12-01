'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import {
  CreditCard,
  Receipt,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Calendar,
  IndianRupee,
  Clock,
  ArrowRight,
  TrendingUp,
  X,
  Send,
  Loader2,
  Ban,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type InvoiceRow = {
  id: string;
  number: string;
  status: string;
  totalPaise: number;
  paidPaise: number;
  dueDate: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  stay?: {
    resident?: {
      profile?: { fullName: string | null } | null;
      mobile: string;
    } | null;
  } | null;
};

export function InvoicesPage() {
  const [items, setItems] = useState<InvoiceRow[]>([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const token = () =>
    typeof window !== 'undefined'
      ? localStorage.getItem('apnaspace_access_token') ?? undefined
      : undefined;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (status) params.set('status', status);
      const res = await apiFetch<InvoiceRow[]>(`/invoices?${params}`, { token: token() });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load invoices');
        return;
      }
      setItems(res.data);
      setError(null);
    } catch {
      setError('API unreachable. Please ensure the server is running.');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function issue(id: string) {
    setActionLoadingId(id);
    setError(null);
    setSuccess(null);
    const res = await apiFetch(`/invoices/${id}/issue`, { method: 'POST', token: token() });
    setActionLoadingId(null);
    if (!res.success) {
      setError(res.error?.message ?? 'Issue failed');
      return;
    }
    setSuccess('Invoice issued successfully! SMS notification sent to resident.');
    await load();
  }

  async function cancel(id: string) {
    if (!confirm('Are you sure you want to cancel this invoice?')) return;
    setActionLoadingId(id);
    setError(null);
    setSuccess(null);
    const res = await apiFetch(`/invoices/${id}/cancel`, {
      method: 'POST',
      token: token(),
      body: JSON.stringify({ reason: 'Cancelled by owner' }),
    });
    setActionLoadingId(null);
    if (!res.success) {
      setError(res.error?.message ?? 'Cancel failed');
      return;
    }
    setSuccess('Invoice cancelled successfully.');
    await load();
  }

  // Filtered list by search
  const filteredInvoices = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter(
      (inv) =>
        inv.number.toLowerCase().includes(q) ||
        inv.stay?.resident?.profile?.fullName?.toLowerCase().includes(q) ||
        inv.stay?.resident?.mobile.includes(q),
    );
  }, [items, search]);

  // Aggregate Calculations
  const totalBilledPaise = useMemo(
    () => items.reduce((sum, inv) => sum + (inv.totalPaise || 0), 0),
    [items],
  );
  const totalCollectedPaise = useMemo(
    () => items.reduce((sum, inv) => sum + (inv.paidPaise || 0), 0),
    [items],
  );
  const totalPendingPaise = useMemo(
    () =>
      items
        .filter((inv) => inv.status !== 'PAID' && inv.status !== 'CANCELLED')
        .reduce((sum, inv) => sum + (inv.totalPaise - (inv.paidPaise || 0)), 0),
    [items],
  );

  return (
    <main className="space-y-6 font-sans">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Invoices &amp; Payments
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
            Monthly billing cycles, digital rent invoices, collection status, and receipts.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Total Invoiced
          </p>
          <p className="text-2xl font-black text-slate-900">
            ₹{(totalBilledPaise / 100).toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-500">{items.length} Invoices generated</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">
            Total Collected
          </p>
          <p className="text-2xl font-black text-emerald-600">
            ₹{(totalCollectedPaise / 100).toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-500">
            {items.filter((i) => i.status === 'PAID').length} Paid invoices
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1">
          <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">
            Pending / Overdue
          </p>
          <p className="text-2xl font-black text-rose-600">
            ₹{(totalPendingPaise / 100).toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-500">
            {items.filter((i) => i.status !== 'PAID' && i.status !== 'CANCELLED').length} Pending
            collection
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            placeholder="Search by invoice number, resident name, or mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All Statuses ({items.length})</option>
            <option value="DRAFT">DRAFT</option>
            <option value="ISSUED">ISSUED</option>
            <option value="OVERDUE">OVERDUE</option>
            <option value="PAID">PAID</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </div>
      </div>

      {/* Status Messages */}
      {success && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </div>
          <button
            onClick={() => setSuccess(null)}
            className="text-emerald-700 hover:text-emerald-900 font-bold"
          >
            &times;
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => setError(null)}
            className="text-amber-700 hover:text-amber-900 font-bold"
          >
            &times;
          </button>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400 bg-white rounded-3xl border border-slate-200">
          Loading invoice records...
        </div>
      ) : filteredInvoices.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center text-slate-500 space-y-2">
          <Receipt className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-bold text-slate-700 text-sm">No invoices found</p>
          <p className="text-xs text-slate-400">
            {search || status
              ? 'Try modifying your search or status filter.'
              : 'Invoices will be automatically generated as rent cycles trigger.'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Invoice #</th>
                  <th className="px-4 py-3.5 font-bold">Resident</th>
                  <th className="px-4 py-3.5 font-bold">Status</th>
                  <th className="px-4 py-3.5 font-bold">Total Amount</th>
                  <th className="px-4 py-3.5 font-bold">Due Date</th>
                  <th className="px-5 py-3.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.map((inv) => {
                  const residentName =
                    inv.stay?.resident?.profile?.fullName ||
                    inv.stay?.resident?.mobile ||
                    'Resident Stay';

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-5 py-3.5 font-bold text-slate-900 flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                          <Receipt className="w-3.5 h-3.5" />
                        </div>
                        <span>#{inv.number}</span>
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="font-semibold text-slate-800 block">{residentName}</span>
                        {inv.stay?.resident?.mobile && (
                          <span className="text-[10px] text-slate-400 font-mono">
                            {inv.stay.resident.mobile}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            inv.status === 'PAID'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : inv.status === 'ISSUED'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : inv.status === 'DRAFT'
                              ? 'bg-slate-100 text-slate-600 border-slate-200'
                              : inv.status === 'OVERDUE'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-slate-100 text-slate-400 border-slate-200'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 font-bold text-slate-900">
                        ₹{(inv.totalPaise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>

                      <td className="px-4 py-3.5 text-slate-600">
                        {inv.dueDate ? (
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>{new Date(inv.dueDate).toLocaleDateString()}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {inv.status === 'DRAFT' && (
                            <button
                              type="button"
                              disabled={actionLoadingId === inv.id}
                              onClick={() => void issue(inv.id)}
                              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-2xs transition flex items-center gap-1"
                            >
                              {actionLoadingId === inv.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Send className="w-3 h-3" />
                              )}
                              <span>Issue</span>
                            </button>
                          )}

                          {inv.status !== 'PAID' && inv.status !== 'CANCELLED' && (
                            <button
                              type="button"
                              disabled={actionLoadingId === inv.id}
                              onClick={() => void cancel(inv.id)}
                              className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 text-slate-600 font-bold text-xs transition"
                              title="Cancel invoice"
                            >
                              Cancel
                            </button>
                          )}

                          {inv.status === 'PAID' && (
                            <span className="text-emerald-600 text-xs font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Settled</span>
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
        </div>
      )}
    </main>
  );
}
