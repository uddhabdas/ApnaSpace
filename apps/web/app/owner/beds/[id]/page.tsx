'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type BedHistoryRecord = {
  stayId: string;
  residentId: string;
  residentName: string;
  residentMobileLast4: string;
  checkInDate: string | null;
  actualCheckout: string | null;
  expectedCheckoutDate: string | null;
  stayStatus: string;
  allocation: {
    startsAt: string;
    endsAt: string | null;
  } | null;
};

type BedHistoryResponse = {
  bed: {
    id: string;
    label: string;
    status: string;
    room?: {
      id: string;
      number: string;
      floor?: {
        name: string;
        building?: {
          name: string;
          property?: { name: string; id: string } | null;
        } | null;
      } | null;
    } | null;
  };
  history: BedHistoryRecord[];
};

export default function BedDetailsPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<BedHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const token = () => localStorage.getItem('apnaspace_access_token') ?? undefined;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<BedHistoryResponse>(`/beds/${params.id}/history`, {
        token: token(),
      });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load bed details and history');
        return;
      }
      setData(res.data);
    } catch {
      setError('API unreachable');
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Compute duration between two dates
  function getDuration(startStr?: string | null, endStr?: string | null) {
    if (!startStr) return '—';
    const start = new Date(startStr);
    const end = endStr ? new Date(endStr) : new Date();
    const diffMs = end.getTime() - start.getTime();
    if (diffMs < 0) return '0 days';
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (days < 30) return `${days} day${days === 1 ? '' : 's'}`;
    const months = Math.floor(days / 30);
    const remDays = days % 30;
    return remDays > 0
      ? `${months} mo${months > 1 ? 's' : ''} ${remDays} d`
      : `${months} month${months > 1 ? 's' : ''}`;
  }

  // Active or current occupant (status ACTIVE or CHECKED_IN or CHECKOUT_REQUESTED)
  const currentResident = data?.history.find(
    (h) =>
      h.stayStatus === 'ACTIVE' ||
      h.stayStatus === 'CHECKED_IN' ||
      h.stayStatus === 'CHECKOUT_REQUESTED',
  );

  return (
    <main className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/owner/rooms"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          ← Back to Rooms &amp; Beds
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Bed Details &amp; History</h1>
      </div>

      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-muted">
          Loading bed history…
        </div>
      ) : data ? (
        <>
          {/* Bed Summary Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-bold text-slate-900">Bed {data.bed.label}</h2>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      data.bed.status === 'AVAILABLE'
                        ? 'bg-emerald-100 text-emerald-800'
                        : data.bed.status === 'OCCUPIED'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {data.bed.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {data.bed.room?.floor?.building?.property?.name ?? 'Property'} ·{' '}
                  {data.bed.room?.floor?.building?.name ?? 'Building'} ·{' '}
                  {data.bed.room?.floor?.name ?? 'Floor'} · Room {data.bed.room?.number ?? '?'}
                </p>
              </div>
            </div>
          </div>

          {/* Current Resident Section */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Current Occupant</h2>
            {currentResident ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 rounded-lg bg-slate-50 p-4 text-sm border border-slate-100">
                <div>
                  <span className="block text-xs font-medium text-muted">Name</span>
                  <Link
                    href={`/owner/residents/${currentResident.residentId}`}
                    className="font-semibold text-brand hover:underline"
                  >
                    {currentResident.residentName}
                  </Link>
                </div>
                <div>
                  <span className="block text-xs font-medium text-muted">Mobile</span>
                  <span className="font-medium text-slate-800">
                    •••• ••• {currentResident.residentMobileLast4}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-medium text-muted">Check-in Date</span>
                  <span className="font-medium text-slate-800">
                    {currentResident.checkInDate
                      ? new Date(currentResident.checkInDate).toLocaleDateString()
                      : '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-medium text-muted">Expected Checkout</span>
                  <span className="font-medium text-slate-800">
                    {currentResident.expectedCheckoutDate
                      ? new Date(currentResident.expectedCheckoutDate).toLocaleDateString()
                      : 'Not scheduled'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-3 rounded-lg bg-emerald-50/70 border border-emerald-200 p-4 text-sm text-emerald-900">
                This bed is currently <strong>{data.bed.status}</strong> with no active resident.
              </div>
            )}
          </section>

          {/* Permanent Historical Occupancy Section */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Resident History</h2>
              <span className="text-xs text-muted">
                {data.history.length} historical occupancy record{data.history.length === 1 ? '' : 's'}
              </span>
            </div>

            {data.history.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-muted">
                No past resident occupancy records recorded for this bed yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                <table className="min-w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                    <tr>
                      <th className="px-4 py-3">Resident</th>
                      <th className="px-4 py-3">Check-in</th>
                      <th className="px-4 py-3">Checkout</th>
                      <th className="px-4 py-3">Duration</th>
                      <th className="px-4 py-3">Expected Checkout</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.history.map((record) => {
                      const isActive =
                        record.stayStatus === 'ACTIVE' ||
                        record.stayStatus === 'CHECKED_IN' ||
                        record.stayStatus === 'CHECKOUT_REQUESTED';
                      return (
                        <tr
                          key={record.stayId}
                          className={`hover:bg-slate-50/75 transition-colors ${
                            isActive ? 'bg-sky-50/30' : ''
                          }`}
                        >
                          <td className="px-4 py-3">
                            <Link
                              href={`/owner/residents/${record.residentId}`}
                              className="font-medium text-brand hover:underline"
                            >
                              {record.residentName}
                            </Link>
                            <div className="text-xs text-muted">
                              •••• {record.residentMobileLast4}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-800">
                            {record.checkInDate
                              ? new Date(record.checkInDate).toLocaleDateString()
                              : '—'}
                          </td>
                          <td className="px-4 py-3">
                            {record.actualCheckout ? (
                              <span className="text-slate-800">
                                {new Date(record.actualCheckout).toLocaleDateString()}
                              </span>
                            ) : isActive ? (
                              <span className="inline-flex items-center text-xs font-semibold text-sky-700">
                                Currently Active
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-700 font-medium">
                            {getDuration(record.checkInDate, record.actualCheckout)}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {record.expectedCheckoutDate
                              ? new Date(record.expectedCheckoutDate).toLocaleDateString()
                              : '—'}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                record.stayStatus === 'CHECKED_OUT'
                                  ? 'bg-slate-100 text-slate-700'
                                  : record.stayStatus === 'ACTIVE'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {record.stayStatus}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </main>
  );
}
