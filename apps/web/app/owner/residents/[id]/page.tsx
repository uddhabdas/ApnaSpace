'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { LoadingState } from '@/components/ui/LoadingState';
import { PaymentStatusBadge } from '@/components/owner/PaymentStatusBadge';

type StaySummary = {
  id: string;
  rentPaise: number;
  depositPaise: number;
  status: string;
  checkInDate?: string | null;
  actualCheckout?: string | null;
  expectedCheckout?: string | null;
  property?: { name: string } | null;
  bed?: {
    id: string;
    label: string;
    room?: { number: string } | null;
  } | null;
};

type ResidentDetail = {
  id: string;
  mobile: string;
  lifecycleStatus: string;
  expectedCheckIn: string | null;
  profile: { fullName: string | null } | null;
  kyc?: Array<{ id: string; status: string; verifiedAt?: string | null }>;
};

type InvoiceRow = {
  id: string;
  number: string;
  status: string;
  totalPaise: number;
  paidPaise?: number;
  dueDate: string | null;
};

const checkinEligible = (s: string) =>
  ['READY_FOR_CHECKIN', 'BED_ALLOCATED', 'PAYMENT_PENDING', 'AGREEMENT_PENDING'].includes(s);

export default function ResidentDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<ResidentDetail | null>(null);
  const [stay, setStay] = useState<StaySummary | null>(null);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [rentRupees, setRentRupees] = useState('');
  const [depositRupees, setDepositRupees] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);

  const token = () => localStorage.getItem('apnaspace_access_token') ?? undefined;

  const load = useCallback(async () => {
    const res = await apiFetch<ResidentDetail>(`/residents/${params.id}`, { token: token() });
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to load resident');
      return;
    }
    setData(res.data);
    const stayRes = await apiFetch<StaySummary>(`/residents/${params.id}/stay`, { token: token() });
    if (stayRes.success) {
      setStay(stayRes.data);
      setRentRupees(String((stayRes.data.rentPaise ?? 0) / 100));
      setDepositRupees(String((stayRes.data.depositPaise ?? 0) / 100));
      const inv = await apiFetch<InvoiceRow[]>(`/invoices?stayId=${stayRes.data.id}&limit=20`, {
        token: token(),
      });
      if (inv.success) setInvoices(inv.data);
    } else {
      setStay(null);
      setInvoices([]);
    }
    setError(null);
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveTerms(e: React.FormEvent) {
    e.preventDefault();
    if (!stay) return;
    setMessage(null);
    setError(null);
    const res = await apiFetch(`/stays/${stay.id}/terms`, {
      method: 'PATCH',
      token: token(),
      body: JSON.stringify({
        rentPaise: Math.round(Number(rentRupees) * 100),
        depositPaise: Math.round(Number(depositRupees) * 100),
      }),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Update terms failed');
      return;
    }
    setMessage('Stay terms updated.');
    await load();
  }

  async function generateInvoice() {
    if (!stay) return;
    setMessage(null);
    setError(null);
    const res = await apiFetch(`/stays/${stay.id}/invoices/generate`, {
      method: 'POST',
      token: token(),
      body: JSON.stringify({}),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Generate failed');
      return;
    }
    setMessage('Invoice generated.');
    await load();
  }

  async function handleCheckin() {
    if (!stay) return;
    setCheckingIn(true);
    setError(null);
    const res = await apiFetch(`/stays/${stay.id}/check-in`, {
      method: 'POST',
      token: token(),
      body: JSON.stringify({}),
    });
    setCheckingIn(false);
    if (!res.success) {
      setError(res.error?.message ?? 'Check-in failed');
      return;
    }
    setMessage('Resident checked in successfully.');
    await load();
  }

  if (!data && !error) {
    return <LoadingState label="Loading resident details..." />;
  }

  const invoiceColumns: DataTableColumn<InvoiceRow>[] = [
    {
      key: 'number',
      header: 'Invoice #',
      render: (inv) => <span className="font-semibold text-ink">{inv.number}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (inv) => <span>₹{Math.round(inv.totalPaise / 100).toLocaleString('en-IN')}</span>,
    },
    {
      key: 'due',
      header: 'Due Date',
      render: (inv) => (inv.dueDate ? new Date(inv.dueDate).toLocaleDateString('en-IN') : '—'),
    },
    {
      key: 'status',
      header: 'Status',
      render: (inv) => <PaymentStatusBadge status={inv.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={
          <Link
            href="/owner/residents"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Residents</span>
          </Link>
        }
        title={data?.profile?.fullName || data?.mobile || 'Resident Details'}
        subtitle={data ? `Mobile: ${data.mobile}` : ''}
        actions={
          data && (
            <>
              <Badge variant={data.lifecycleStatus === 'ACTIVE' ? 'success' : 'info'}>
                {data.lifecycleStatus.replace(/_/g, ' ')}
              </Badge>
              {stay && checkinEligible(data.lifecycleStatus) && (
                <Button loading={checkingIn} onClick={handleCheckin}>
                  Complete Check-in
                </Button>
              )}
            </>
          )
        }
      />

      {message && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Personal & KYC Info */}
          <div className="lg:col-span-5 space-y-5">
            <Card>
              <CardHeader title="Personal & Contact Information" />
              <dl className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-ink-muted">Full Name</dt>
                  <dd className="font-semibold text-ink mt-0.5">
                    {data.profile?.fullName || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Mobile</dt>
                  <dd className="font-semibold text-ink mt-0.5">{data.mobile}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Property &amp; Room</dt>
                  <dd className="font-semibold text-ink mt-0.5">
                    {stay?.property?.name || '—'}
                    {stay?.bed?.room?.number ? ` / R${stay.bed.room.number}` : ''}
                    {stay?.bed?.label ? ` (${stay.bed.label})` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">KYC Status</dt>
                  <dd className="mt-0.5">
                    <Badge variant={data.kyc?.[0]?.status === 'VERIFIED' ? 'success' : 'warning'}>
                      {data.kyc?.[0]?.status || 'PENDING'}
                    </Badge>
                  </dd>
                </div>
              </dl>
            </Card>

            {stay && (
              <Card>
                <CardHeader title="Stay & Rent Terms" />
                <form onSubmit={saveTerms} className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Monthly Rent (₹)"
                      type="number"
                      value={rentRupees}
                      onChange={(e) => setRentRupees(e.target.value)}
                    />
                    <Input
                      label="Security Deposit (₹)"
                      type="number"
                      value={depositRupees}
                      onChange={(e) => setDepositRupees(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <Button type="submit" size="sm">
                      Save Terms
                    </Button>
                    <Button type="button" variant="secondary" size="sm" onClick={generateInvoice}>
                      Generate Invoice
                    </Button>
                  </div>
                </form>
              </Card>
            )}
          </div>

          {/* Invoice History */}
          <div className="lg:col-span-7">
            <Card padding="none" className="overflow-hidden">
              <div className="px-5 pt-5 pb-3">
                <CardHeader title="Invoice & Payment History" className="mb-0" />
              </div>
              <DataTable
                columns={invoiceColumns}
                data={invoices}
                keyExtractor={(i) => i.id}
                emptyState={
                  <div className="p-8 text-center text-xs text-ink-muted">
                    No invoices generated for this stay yet.
                  </div>
                }
              />
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
