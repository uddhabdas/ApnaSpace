'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type Lead = {
  id: string;
  name: string;
  phone: string;
  status: string;
  message?: string | null;
  visitScheduledAt?: string | null;
  tokenAmountPaise?: number | null;
  createdAt: string;
};

const STATUSES = ['INQUIRY', 'VISIT_SCHEDULED', 'TOKEN_PENDING', 'TOKEN_PAID', 'CHECKIN', 'LOST'];

export function LeadsDeskPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('');

  const load = useCallback(async () => {
    setLoading(true);
    const q = filter ? `?status=${encodeURIComponent(filter)}` : '';
    const res = await apiFetch<Lead[]>(`/leads${q}`);
    if (res.success) setLeads(res.data);
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function patchStatus(id: string, status: string) {
    await apiFetch(`/leads/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    await load();
  }

  async function markTokenPaid(id: string) {
    await apiFetch(`/leads/${id}/mark-token-paid`, { method: 'POST', body: '{}' });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Lead pipeline</h1>
          <p className="text-sm text-slate-500">Enquiries from public PG pages through token booking.</p>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading leads…</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Token</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead.id} className="border-t border-slate-100">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{lead.name}</div>
                    <div className="text-xs text-slate-500">{lead.phone}</div>
                    {lead.message ? <div className="text-xs text-slate-600 mt-1">{lead.message}</div> : null}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={lead.status}
                      onChange={(e) => patchStatus(lead.id, e.target.value)}
                      className="rounded-lg border border-slate-200 text-xs px-2 py-1"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {lead.tokenAmountPaise ? `₹${(lead.tokenAmountPaise / 100).toLocaleString('en-IN')}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {new Date(lead.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    {lead.status === 'TOKEN_PENDING' ? (
                      <button
                        type="button"
                        onClick={() => markTokenPaid(lead.id)}
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Mark token paid
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
              {!leads.length ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No leads yet. Share your public PG link to collect enquiries.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}