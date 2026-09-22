'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type RentPlan = {
  id: string;
  name: string;
  rentPaise: number;
  depositPaise: number;
  cycle: string;
};

export function RentPlansPage() {
  const [items, setItems] = useState<RentPlan[]>([]);
  const [name, setName] = useState('');
  const [rentRupees, setRentRupees] = useState('8000');
  const [depositRupees, setDepositRupees] = useState('8000');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const token = () => localStorage.getItem('apnaspace_access_token') ?? undefined;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<RentPlan[]>('/rent-plans', { token: token() });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load rent plans');
        return;
      }
      setItems(res.data);
      setError(null);
    } catch {
      setError('API unreachable');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createPlan() {
    const rentPaise = Math.round(Number(rentRupees) * 100);
    const depositPaise = Math.round(Number(depositRupees) * 100);
    if (!name.trim() || Number.isNaN(rentPaise) || Number.isNaN(depositPaise)) {
      setError('Enter a name and valid amounts');
      return;
    }
    const res = await apiFetch('/rent-plans', {
      method: 'POST',
      token: token(),
      body: JSON.stringify({ name: name.trim(), rentPaise, depositPaise, cycle: 'MONTHLY' }),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Create failed');
      return;
    }
    setName('');
    await load();
  }

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Rent plans</h1>
        <p className="mt-1 text-sm text-muted">
          Templates for stay rent and deposit (amounts stored as integer paise).
        </p>
      </div>

      <section className="space-y-3 rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="font-medium">Create plan</h2>
        <div className="grid gap-3 md:grid-cols-4">
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="Monthly rent (₹)"
            value={rentRupees}
            onChange={(e) => setRentRupees(e.target.value)}
          />
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="Deposit (₹)"
            value={depositRupees}
            onChange={(e) => setDepositRupees(e.target.value)}
          />
          <button
            type="button"
            className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white"
            onClick={() => void createPlan()}
          >
            Create
          </button>
        </div>
      </section>

      {loading && <p className="text-sm text-muted">Loading…</p>}
      {error && <p className="text-sm text-amber-800">{error}</p>}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Rent</th>
              <th className="px-4 py-3 font-medium">Deposit</th>
              <th className="px-4 py-3 font-medium">Cycle</th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id} className="border-b border-slate-100">
                <td className="px-4 py-3 font-medium">{p.name}</td>
                <td className="px-4 py-3">₹{(p.rentPaise / 100).toFixed(2)}</td>
                <td className="px-4 py-3">₹{(p.depositPaise / 100).toFixed(2)}</td>
                <td className="px-4 py-3">{p.cycle}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
