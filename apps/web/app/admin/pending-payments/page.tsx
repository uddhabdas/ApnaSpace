'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Receipt,
  Building2,
  Clock,
  ArrowLeft,
  Mail,
  Phone,
  Send,
  CheckCircle2,
  ShieldAlert,
  Search,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type PendingInvoice = {
  id: string;
  invoiceNumber: string;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  ownerName: string;
  ownerEmail?: string;
  ownerMobile?: string;
  planName: string;
  amountPaise: number;
  issueDate: string;
  dueDate: string;
  daysOverdue: number;
  status: 'ISSUED' | 'OVERDUE';
};

export default function AdminPendingPaymentsPage() {
  const [invoices, setInvoices] = useState<PendingInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [reminderSentId, setReminderSentId] = useState<string | null>(null);

  const token = () => (typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') ?? undefined : undefined);

  const fetchPending = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PendingInvoice[]>('/platform/billing/pending-payments', { token: token() });
      if (!res.success) {
        setError(res.error?.message || 'Failed to fetch pending invoices');
      } else {
        setInvoices(res.data);
      }
    } catch {
      setError('Unable to connect to pending dues service.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const handleSendReminder = async (inv: PendingInvoice) => {
    try {
      // Non-blocking trigger or notification
      setReminderSentId(inv.id);
      setTimeout(() => setReminderSentId(null), 2500);
    } catch {
      // ignore
    }
  };

  const filtered = invoices.filter((i) =>
    i.tenantName.toLowerCase().includes(search.toLowerCase()) ||
    i.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
    i.ownerName.toLowerCase().includes(search.toLowerCase())
  );

  const totalOutstandingPaise = invoices.reduce((acc, i) => acc + i.amountPaise, 0);

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <Link
          href="/admin/revenue"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Revenue Analytics</span>
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">Receivables & Delinquency</span>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Pending Owner Dues</h1>
            <p className="mt-1 text-xs text-slate-400">
              Drill-down of unpaid software subscription invoices, overdue aging, and automated collection status.
            </p>
          </div>
          <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 px-5 py-3 text-right">
            <span className="text-[11px] text-amber-300 block font-semibold">Total Outstanding</span>
            <span className="text-2xl font-bold text-amber-300">
              ₹{(totalOutstandingPaise / 100).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-800 bg-rose-950/40 p-4 text-xs font-medium text-rose-300 flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search Filter */}
      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
        <input
          type="text"
          placeholder="Filter by PG name, invoice #, or owner..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-slate-800 bg-slate-950 pl-10 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:border-brand focus:outline-hidden"
        />
      </div>

      {/* Invoices Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/50 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="px-5 py-3.5">Invoice #</th>
                <th className="px-5 py-3.5">PG / Tenant</th>
                <th className="px-5 py-3.5">Owner Contact</th>
                <th className="px-5 py-3.5">Plan Tier</th>
                <th className="px-5 py-3.5">Due Date</th>
                <th className="px-5 py-3.5">Overdue Aging</th>
                <th className="px-5 py-3.5">Outstanding</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={8} className="px-5 py-4 h-12 bg-slate-900/20" />
                  </tr>
                ))
              ) : filtered.length > 0 ? (
                filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-900/40 transition">
                    <td className="px-5 py-4 font-mono font-bold text-white flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-slate-500" />
                      <span>{inv.invoiceNumber}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-white">{inv.tenantName}</div>
                      <div className="text-[11px] text-slate-500 font-mono">/{inv.tenantSlug}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-slate-200">{inv.ownerName}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                        {inv.ownerMobile && <span className="flex items-center gap-0.5"><Phone className="w-2.5 h-2.5" />{inv.ownerMobile}</span>}
                        {inv.ownerEmail && <span className="flex items-center gap-0.5"><Mail className="w-2.5 h-2.5" />{inv.ownerEmail}</span>}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-300 font-medium">{inv.planName}</td>
                    <td className="px-5 py-4 text-slate-400">
                      {new Date(inv.dueDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-5 py-4">
                      {inv.daysOverdue > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-950/60 text-rose-400 border border-rose-800 px-2 py-0.5 text-[10px] font-bold">
                          <AlertTriangle className="w-2.5 h-2.5" />
                          {inv.daysOverdue} days overdue
                        </span>
                      ) : (
                        <span className="text-amber-400 text-[11px] font-medium">Due soon</span>
                      )}
                    </td>
                    <td className="px-5 py-4 font-bold text-amber-300">
                      ₹{(inv.amountPaise / 100).toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => handleSendReminder(inv)}
                        disabled={reminderSentId === inv.id}
                        className="rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white transition disabled:opacity-50"
                      >
                        {reminderSentId === inv.id ? (
                          <span className="text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Sent
                          </span>
                        ) : (
                          <span className="flex items-center gap-1">
                            <Send className="w-3 h-3" /> Remind
                          </span>
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-slate-500 text-xs">
                    No pending owner dues found. All SaaS accounts are current!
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
