'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type HubMode = 'mess' | 'visitors' | 'staff' | 'pl';

export function OperationsHub({ mode }: { mode: HubMode }) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [payload, setPayload] = useState<unknown>(null);

  const token = () =>
    typeof window !== 'undefined'
      ? localStorage.getItem('apnaspace_access_token') ?? undefined
      : undefined;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let path = '';
      if (mode === 'mess') path = '/mess/meal-plans';
      if (mode === 'visitors') path = '/visitors';
      if (mode === 'staff') path = '/staff';
      if (mode === 'pl') {
        const props = await apiFetch<{ id: string; name: string }[]>('/properties', {
          token: token(),
        });
        const first = props.success && Array.isArray(props.data) ? props.data[0] : null;
        if (!first) {
          setPayload({ message: 'Add a property first to view P&L.' });
          return;
        }
        const to = new Date();
        const from = new Date();
        from.setDate(1);
        path = `/property-pl/summary?propertyId=${first.id}&from=${from.toISOString()}&to=${to.toISOString()}`;
      }
      const res = await apiFetch(path, { token: token() });
      if (!res.success) {
        setError(res.error?.message || 'Request failed');
        return;
      }
      setPayload(res.data);
    } catch {
      setError('Server unreachable');
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    load();
  }, [load]);

  const titles: Record<HubMode, string> = {
    mess: 'Mess & Kitchen',
    visitors: 'Visitor Log & Gate Pass',
    staff: 'Staff Management',
    pl: 'Property P&L',
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">{titles[mode]}</h1>
        <button
          type="button"
          onClick={() => load()}
          className="text-sm px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
        >
          Refresh
        </button>
      </div>
      <p className="text-sm text-slate-500">
        APIs are live for menus, mess attendance, procurement, visitor QR check-in/out, staff onboarding,
        utility readings, and branch P&L. Use Postman or extend this UI next.
      </p>
      {loading && <p className="text-sm text-slate-400">Loading…</p>}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {!loading && payload != null && (
        <pre className="text-xs bg-slate-950 text-slate-100 p-4 rounded-xl overflow-auto max-h-[60vh]">
          {JSON.stringify(payload, null, 2)}
        </pre>
      )}
    </div>
  );
}