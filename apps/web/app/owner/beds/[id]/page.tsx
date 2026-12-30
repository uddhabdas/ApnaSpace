'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Bed, User } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { LoadingState } from '@/components/ui/LoadingState';
import { EmptyState } from '@/components/ui/EmptyState';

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

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('apnaspace_access_token') ?? undefined;
      const res = await apiFetch<BedHistoryResponse>(`/beds/${params.id}/history`, { token });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load bed details');
        return;
      }
      setData(res.data);
    } catch {
      setError('Unable to reach API');
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const currentResident = data?.history.find(
    (h) =>
      h.stayStatus === 'ACTIVE' ||
      h.stayStatus === 'CHECKED_IN' ||
      h.stayStatus === 'CHECKOUT_REQUESTED',
  );

  const historyColumns: DataTableColumn<BedHistoryRecord>[] = [
    {
      key: 'resident',
      header: 'Resident',
      render: (h) => (
        <Link href={`/owner/residents/${h.residentId}`} className="font-semibold text-brand hover:underline">
          {h.residentName}
        </Link>
      ),
    },
    {
      key: 'checkIn',
      header: 'Check-In',
      render: (h) => (h.checkInDate ? new Date(h.checkInDate).toLocaleDateString('en-IN') : '—'),
    },
    {
      key: 'checkout',
      header: 'Check-Out',
      render: (h) =>
        h.actualCheckout
          ? new Date(h.actualCheckout).toLocaleDateString('en-IN')
          : h.expectedCheckoutDate
          ? `Exp: ${new Date(h.expectedCheckoutDate).toLocaleDateString('en-IN')}`
          : 'Active',
    },
    {
      key: 'status',
      header: 'Stay Status',
      render: (h) => (
        <Badge variant={h.stayStatus === 'ACTIVE' || h.stayStatus === 'CHECKED_IN' ? 'success' : 'neutral'}>
          {h.stayStatus}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={
          <Link
            href="/owner/rooms"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Rooms &amp; Beds</span>
          </Link>
        }
        title={data ? `Bed ${data.bed.label}` : 'Bed Details'}
        subtitle={
          data
            ? `${data.bed.room?.floor?.building?.property?.name ?? 'Property'} • ${data.bed.room?.floor?.name ?? 'Floor'} • Room ${data.bed.room?.number ?? '—'}`
            : 'Allocation & stay history'
        }
        actions={
          data && (
            <Badge
              variant={
                data.bed.status === 'AVAILABLE'
                  ? 'success'
                  : data.bed.status === 'OCCUPIED'
                  ? 'info'
                  : 'warning'
              }
            >
              {data.bed.status}
            </Badge>
          )
        }
      />

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading bed details..." />
      ) : data ? (
        <>
          <Card>
            <CardHeader title="Current Occupant" />
            {currentResident ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-surface border border-surface-border text-xs">
                <div>
                  <span className="text-ink-muted">Name</span>
                  <Link
                    href={`/owner/residents/${currentResident.residentId}`}
                    className="block font-semibold text-brand hover:underline mt-0.5"
                  >
                    {currentResident.residentName}
                  </Link>
                </div>
                <div>
                  <span className="text-ink-muted">Mobile</span>
                  <p className="font-semibold text-ink mt-0.5">
                    ••••{currentResident.residentMobileLast4}
                  </p>
                </div>
                <div>
                  <span className="text-ink-muted">Check-in Date</span>
                  <p className="font-semibold text-ink mt-0.5">
                    {currentResident.checkInDate
                      ? new Date(currentResident.checkInDate).toLocaleDateString('en-IN')
                      : '—'}
                  </p>
                </div>
                <div>
                  <span className="text-ink-muted">Stay Status</span>
                  <div className="mt-0.5">
                    <Badge variant="success">{currentResident.stayStatus}</Badge>
                  </div>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={<User className="w-5 h-5" />}
                title="No active occupant"
                description="This bed is currently unallocated."
              />
            )}
          </Card>

          <Card padding="none" className="overflow-hidden">
            <div className="px-5 pt-5 pb-3">
              <CardHeader title="Allocation History" className="mb-0" />
            </div>
            <DataTable
              columns={historyColumns}
              data={data.history}
              keyExtractor={(h) => h.stayId}
              emptyState={
                <div className="p-6 text-center text-xs text-ink-muted">
                  No past allocations recorded for this bed.
                </div>
              }
            />
          </Card>
        </>
      ) : (
        <EmptyState icon={<Bed className="w-5 h-5" />} title="Bed not found" />
      )}
    </div>
  );
}
