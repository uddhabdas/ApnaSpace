'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type BedRow = {
  id: string;
  label: string;
  status: string;
  room: {
    number: string;
    floor: {
      name: string;
      building: { name: string; property: { name: string } };
    };
  };
};

export default function RoomsBedsPage() {
  const [beds, setBeds] = useState<BedRow[]>([]);
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('apnaspace_access_token') ?? undefined;
        const q = new URLSearchParams({ limit: '100' });
        if (status) q.set('status', status);
        const res = await apiFetch<BedRow[]>(`/beds?${q.toString()}`, { token });
        if (!res.success) {
          setError(res.error?.message ?? 'Failed to load beds');
          return;
        }
        setItemsSafe(res.data);
        setError(null);
      } catch {
        setError('API unreachable');
      } finally {
        setLoading(false);
      }
    })();

    function setItemsSafe(data: BedRow[]) {
      setBeds(data);
    }
  }, [status]);

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Rooms &amp; Beds</h1>
          <p className="mt-1 text-sm text-muted">Filter inventory across the current tenant</p>
        </div>
        <select
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="AVAILABLE">Available</option>
          <option value="OCCUPIED">Occupied</option>
          <option value="RESERVED">Reserved</option>
          <option value="MAINTENANCE">Maintenance</option>
          <option value="BLOCKED">Blocked</option>
        </select>
      </div>

      {loading && <p className="text-sm text-muted">Loading…</p>}
      {error && <p className="text-sm text-amber-800">{error}</p>}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Property</th>
              <th className="px-4 py-3 font-medium">Building</th>
              <th className="px-4 py-3 font-medium">Floor</th>
              <th className="px-4 py-3 font-medium">Room</th>
              <th className="px-4 py-3 font-medium">Bed</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {beds.map((bed) => (
              <tr key={bed.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/75 transition-colors">
                <td className="px-4 py-3">{bed.room.floor.building.property.name}</td>
                <td className="px-4 py-3">{bed.room.floor.building.name}</td>
                <td className="px-4 py-3">{bed.room.floor.name}</td>
                <td className="px-4 py-3">{bed.room.number}</td>
                <td className="px-4 py-3 font-medium">{bed.label}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{bed.status}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/owner/beds/${bed.id}`}
                    className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 text-brand hover:underline"
                  >
                    View History
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && beds.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-muted">No beds match this filter.</p>
        )}
      </div>
    </main>
  );
}
