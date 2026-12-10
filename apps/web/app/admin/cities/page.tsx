'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { MapPin, Plus, RefreshCw } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { invalidatePlatformCitiesCache } from '@/hooks/use-platform-cities';

type CityRow = {
  id: string;
  name: string;
  slug: string;
  state: string | null;
  sortOrder: number;
  active: boolean;
};

export default function AdminCitiesPage() {
  const [items, setItems] = useState<CityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [state, setState] = useState('');
  const [error, setError] = useState<string | null>(null);

  const token = () =>
    typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') ?? undefined : undefined;

  const load = useCallback(async () => {
    setLoading(true);
    const res = await apiFetch<CityRow[]>('/platform/cities?includeInactive=true', {
      token: token(),
    });
    if (res.success) setItems(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onAdd(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await apiFetch('/platform/cities', {
      method: 'POST',
      token: token(),
      body: JSON.stringify({ name: name.trim(), state: state.trim() || undefined }),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to add city');
      return;
    }
    setName('');
    setState('');
    invalidatePlatformCitiesCache();
    await load();
  }

  async function toggleActive(row: CityRow) {
    await apiFetch(`/platform/cities/${row.id}`, {
      method: 'PATCH',
      token: token(),
      body: JSON.stringify({ active: !row.active }),
    });
    invalidatePlatformCitiesCache();
    await load();
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <MapPin className="w-5 h-5 text-[#1F4B99]" />
          Platform cities
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Super Admin manages this list. PG owners and public search only pick from these cities —
          no manual typing.
        </p>
      </div>

      <form onSubmit={onAdd} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-800">Add city</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-xs font-semibold text-slate-600">
            City name
            <input
              className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="e.g. Noida"
            />
          </label>
          <label className="text-xs font-semibold text-slate-600">
            State (optional)
            <input
              className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="e.g. Uttar Pradesh"
            />
          </label>
        </div>
        {error ? <p className="text-xs text-rose-600">{error}</p> : null}
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-[#1F4B99] px-4 py-2 text-xs font-bold text-white"
        >
          <Plus className="w-3.5 h-3.5" />
          Add city
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <span className="text-xs font-bold text-slate-700">Catalog ({items.length})</span>
          <button
            type="button"
            onClick={() => load()}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
        {loading ? (
          <p className="p-6 text-xs text-slate-500">Loading…</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-[10px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2">City</th>
                <th className="px-4 py-2">State</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium">{row.name}</td>
                  <td className="px-4 py-3 text-slate-600">{row.state ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        row.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {row.active ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleActive(row)}
                      className="text-xs font-semibold text-[#1F4B99] hover:underline"
                    >
                      {row.active ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}