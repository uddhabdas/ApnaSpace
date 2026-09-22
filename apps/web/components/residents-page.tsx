'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type ResidentRow = {
  id: string;
  mobile: string;
  lifecycleStatus: string;
  expectedCheckIn: string | null;
  fullName: string | null;
  propertyName: string | null;
  roomNumber: string | null;
  bedLabel: string | null;
};

type BedOption = {
  id: string;
  label: string;
  room?: { number: string };
};

export function ResidentsPage({ basePath }: { basePath: string }) {
  const [items, setItems] = useState<ResidentRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [mobile, setMobile] = useState('');
  const [expectedCheckIn, setExpectedCheckIn] = useState('');
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);
  const [allocateFor, setAllocateFor] = useState<ResidentRow | null>(null);
  const [beds, setBeds] = useState<BedOption[]>([]);
  const [bedId, setBedId] = useState('');

  const token = () => localStorage.getItem('apnaspace_access_token') ?? undefined;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (status) params.set('lifecycleStatus', status);
      if (search) params.set('search', search);
      const res = await apiFetch<ResidentRow[]>(`/residents?${params}`, { token: token() });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load residents');
        return;
      }
      setItems(res.data);
    } catch {
      setError('API unreachable. Sign in on the tenant host and ensure the API is running.');
    } finally {
      setLoading(false);
    }
  }, [status, search]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitInvite() {
    setInviteMsg(null);
    const res = await apiFetch<ResidentRow>('/residents', {
      method: 'POST',
      token: token(),
      body: JSON.stringify({
        mobile,
        ...(expectedCheckIn ? { expectedCheckIn } : {}),
      }),
    });
    if (!res.success) {
      setInviteMsg(res.error?.message ?? 'Invite failed');
      return;
    }
    setInviteMsg('Resident invited. They can verify OTP on the resident login.');
    setInviteOpen(false);
    setMobile('');
    setExpectedCheckIn('');
    await load();
  }

  async function openAllocate(row: ResidentRow) {
    setAllocateFor(row);
    setBedId('');
    const res = await apiFetch<BedOption[]>('/beds/available?limit=50', { token: token() });
    if (res.success) setBeds(res.data);
  }

  async function submitAllocate() {
    if (!allocateFor || !bedId) return;
    const res = await apiFetch(`/residents/${allocateFor.id}/allocate-bed`, {
      method: 'POST',
      token: token(),
      body: JSON.stringify({ bedId }),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Allocation failed');
      return;
    }
    setAllocateFor(null);
    await load();
  }

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Residents</h1>
          <p className="mt-1 text-sm text-muted">Invite, track onboarding, allocate beds</p>
        </div>
        <button
          type="button"
          className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white"
          onClick={() => setInviteOpen(true)}
        >
          Invite Resident
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          placeholder="Search name or mobile"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="INVITED">INVITED</option>
          <option value="OTP_VERIFIED">OTP_VERIFIED</option>
          <option value="PROFILE_PENDING">PROFILE_PENDING</option>
          <option value="BED_ALLOCATED">BED_ALLOCATED</option>
          <option value="ACTIVE">ACTIVE</option>
        </select>
      </div>

      {inviteMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {inviteMsg}
        </div>
      )}
      {loading && <p className="text-sm text-muted">Loading…</p>}
      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {error}
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-muted">
          No residents yet. Invite the first resident with a mobile number.
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Mobile</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Room</th>
              <th className="px-4 py-3 font-medium">Bed</th>
              <th className="px-4 py-3 font-medium">Expected</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} className="border-b border-slate-100 last:border-0">
                <td className="px-4 py-3">{r.fullName ?? '—'}</td>
                <td className="px-4 py-3">{r.mobile}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{r.lifecycleStatus}</span>
                </td>
                <td className="px-4 py-3">{r.roomNumber ?? '—'}</td>
                <td className="px-4 py-3">{r.bedLabel ?? '—'}</td>
                <td className="px-4 py-3">
                  {r.expectedCheckIn ? new Date(r.expectedCheckIn).toLocaleDateString() : '—'}
                </td>
                <td className="space-x-2 px-4 py-3">
                  <Link className="text-brand hover:underline" href={`${basePath}/residents/${r.id}`}>
                    View
                  </Link>
                  {r.lifecycleStatus === 'READY_FOR_CHECKIN' ? (
                    <Link
                      className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 shadow-sm"
                      href={`${basePath}/residents/${r.id}`}
                    >
                      Check In
                    </Link>
                  ) : null}
                  {r.lifecycleStatus === 'PROFILE_PENDING' || r.lifecycleStatus === 'KYC_VERIFIED' ? (
                    <button type="button" className="text-brand hover:underline" onClick={() => void openAllocate(r)}>
                      Allocate Bed
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {inviteOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold">Invite Resident</h2>
            <label className="mt-4 block text-sm">
              Mobile
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+910000000099"
              />
            </label>
            <label className="mt-3 block text-sm">
              Expected check-in (optional)
              <input
                type="date"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                value={expectedCheckIn}
                onChange={(e) => setExpectedCheckIn(e.target.value)}
              />
            </label>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="rounded-lg px-3 py-2 text-sm" onClick={() => setInviteOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white"
                onClick={() => void submitInvite()}
              >
                Invite Resident
              </button>
            </div>
          </div>
        </div>
      )}

      {allocateFor && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold">Allocate bed</h2>
            <p className="mt-1 text-sm text-muted">{allocateFor.mobile}</p>
            <label className="mt-4 block text-sm">
              Available bed
              <select
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                value={bedId}
                onChange={(e) => setBedId(e.target.value)}
              >
                <option value="">Select…</option>
                {beds.map((b) => (
                  <option key={b.id} value={b.id}>
                    Room {b.room?.number ?? '?'} · Bed {b.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="rounded-lg px-3 py-2 text-sm" onClick={() => setAllocateFor(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white"
                onClick={() => void submitAllocate()}
              >
                Allocate
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
