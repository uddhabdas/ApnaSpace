'use client';

import { useState } from 'react';
import { getApiBaseUrl } from '@/lib/api';

export function ExportsPage() {
  const [from, setFrom] = useState(() => new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));

  function download(path: string, filename: string) {
    const token = localStorage.getItem('apnaspace_access_token');
    const url = `${getApiBaseUrl()}${path}?from=${encodeURIComponent(new Date(from).toISOString())}&to=${encodeURIComponent(new Date(to + 'T23:59:59').toISOString())}`;
    const a = document.createElement('a');
    fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {}, credentials: 'include' })
      .then((r) => r.blob())
      .then((blob) => {
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        a.click();
      });
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Accounting exports</h1>
        <p className="text-sm text-slate-500">GST invoice breakdown and Tally-friendly payment receipts.</p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-medium text-slate-600">
            From
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-medium text-slate-600">
            To
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" />
          </label>
        </div>
        <button
          type="button"
          onClick={() => download('/exports/gst-invoices.csv', 'gst-invoices.csv')}
          className="w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white"
        >
          Download GST invoices CSV
        </button>
        <button
          type="button"
          onClick={() => download('/exports/tally-payments.csv', 'tally-payments.csv')}
          className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-800"
        >
          Download Tally payments CSV
        </button>
      </div>
    </div>
  );
}