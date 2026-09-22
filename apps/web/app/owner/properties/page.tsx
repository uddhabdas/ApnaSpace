'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type PropertyRow = {
  id: string;
  name: string;
  city: string | null;
  status: string;
  buildingCount: number;
  roomCount: number;
  bedCount: number;
  occupiedBedCount: number;
  occupancyPercent: number;
};

export default function PropertiesPage() {
  const [items, setItems] = useState<PropertyRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        const token = localStorage.getItem('apnaspace_access_token') ?? undefined;
        const res = await apiFetch<PropertyRow[]>('/properties?limit=50', { token });
        if (!res.success) {
          setError(res.error?.message ?? 'Failed to load properties');
          return;
        }
        setItems(res.data);
      } catch {
        setError('API unreachable. Sign in on the tenant host and ensure the API is running.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Properties</h1>
          <p className="mt-1 text-sm text-muted">Tenant-scoped property hierarchy</p>
        </div>
        <button
          type="button"
          className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white"
          onClick={() => {
            alert('Create property form wires to POST /properties (API ready).');
          }}
        >
          Create property
        </button>
      </div>

      {loading && <p className="text-sm text-muted">Loading…</p>}
      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {error}
        </div>
      )}
      {!loading && !error && items.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-muted">
          No properties yet. Create the first property for this tenant.
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">City</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Buildings</th>
              <th className="px-4 py-3 font-medium">Rooms</th>
              <th className="px-4 py-3 font-medium">Beds</th>
              <th className="px-4 py-3 font-medium">Occupancy</th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id} className="border-b border-slate-100 last:border-0">
                <td className="px-4 py-3">
                  <Link className="font-medium text-brand hover:underline" href={`/owner/properties/${p.id}`}>
                    {p.name}
                  </Link>
                </td>
                <td className="px-4 py-3">{p.city ?? '—'}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{p.status}</span>
                </td>
                <td className="px-4 py-3">{p.buildingCount}</td>
                <td className="px-4 py-3">{p.roomCount}</td>
                <td className="px-4 py-3">{p.bedCount}</td>
                <td className="px-4 py-3">
                  {p.occupiedBedCount}/{p.bedCount} ({p.occupancyPercent}%)
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
