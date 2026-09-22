'use client';

import { useCallback, useEffect, useState } from 'react';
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
  stay?: { resident?: { profile?: { fullName: string | null } | null; mobile: string } | null } | null;
};

export function InvoicesPage() {
  const [items, setItems] = useState<InvoiceRow[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const token = () => localStorage.getItem('apnaspace_access_token') ?? undefined;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (status) params.set('status', status);
      const res = await apiFetch<InvoiceRow[]>(`/invoices?${params}`, { token: token() });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load invoices');
        return;
      }
      setItems(res.data);
      setError(null);
    } catch {
      setError('API unreachable');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function issue(id: string) {
    const res = await apiFetch(`/invoices/${id}/issue`, { method: 'POST', token: token() });
    if (!res.success) {
      setError(res.error?.message ?? 'Issue failed');
      return;
    }
    await load();
  }

  async function cancel(id: string) {
    const res = await apiFetch(`/invoices/${id}/cancel`, {
      method: 'POST',
      token: token(),
      body: JSON.stringify({ reason: 'Cancelled by staff' }),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Cancel failed');
      return;
    }
    await load();
  }

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Invoices</h1>
        <p className="mt-1 text-sm text-muted">Draft → Issue. Payments arrive in a later phase.</p>
      </div>
      <select
        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
        value={status}
        onChange={(e) => setStatus(e.target.value)}
      >
        <option value="">All statuses</option>
        <option value="DRAFT">DRAFT</option>
        <option value="ISSUED">ISSUED</option>
        <option value="OVERDUE">OVERDUE</option>
        <option value="PAID">PAID</option>
        <option value="CANCELLED">CANCELLED</option>
      </select>
      {loading && <p className="text-sm text-muted">Loading…</p>}
      {error && <p className="text-sm text-amber-800">{error}</p>}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Number</th>
              <th className="px-4 py-3 font-medium">Resident</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Due</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((inv) => (
              <tr key={inv.id} className="border-b border-slate-100">
                <td className="px-4 py-3 font-medium">{inv.number}</td>
                <td className="px-4 py-3">
                  {inv.stay?.resident?.profile?.fullName ?? inv.stay?.resident?.mobile ?? '—'}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{inv.status}</span>
                </td>
                <td className="px-4 py-3">₹{(inv.totalPaise / 100).toFixed(2)}</td>
                <td className="px-4 py-3">
                  {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : '—'}
                </td>
                <td className="space-x-2 px-4 py-3">
                  {inv.status === 'DRAFT' && (
                    <button type="button" className="text-brand hover:underline" onClick={() => void issue(inv.id)}>
                      Issue
                    </button>
                  )}
                  {(inv.status === 'DRAFT' || inv.status === 'ISSUED' || inv.status === 'OVERDUE') && (
                    <button type="button" className="text-slate-600 hover:underline" onClick={() => void cancel(inv.id)}>
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
