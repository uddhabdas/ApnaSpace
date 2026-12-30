'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { LoadingState } from '@/components/ui/LoadingState';
import { PaymentStatusBadge } from '@/components/owner/PaymentStatusBadge';

type BillingSummary = {
  subscription?: {
    id?: string;
    status?: string;
    billingCycle?: string;
    currentPeriodEnd?: string;
    plan?: {
      name?: string;
      pricePaise?: number;
      monthlyPricePaise?: number;
    };
  };
  invoices?: Array<{
    id: string;
    number?: string;
    amountPaise?: number;
    totalPaise?: number;
    status: string;
    createdAt: string;
  }>;
};

export default function OwnerBillingPage() {
  const [data, setData] = useState<BillingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBilling = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let res = await apiFetch<any>('/owner/billing', { redirectOn401: false });
      if (!res.success || !res.data) {
        res = await apiFetch<any>('/owner/billing/summary', { redirectOn401: false });
      }
      if (res.success && res.data) {
        setData(res.data);
      } else {
        setError(res.error?.message || 'Unable to load subscription details.');
      }
    } catch {
      setError('Unable to reach API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBilling();
  }, [loadBilling]);

  const invoices = data?.invoices || [];
  const sub = data?.subscription;

  const columns: DataTableColumn<NonNullable<BillingSummary['invoices']>[number]>[] = [
    {
      key: 'number',
      header: 'Invoice #',
      render: (inv) => <span className="font-semibold text-ink">{inv.number || inv.id.slice(0, 8)}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (inv) => (
        <span className="font-semibold">
          ₹{Math.round(((inv.totalPaise ?? inv.amountPaise) || 0) / 100).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      render: (inv) => new Date(inv.createdAt).toLocaleDateString('en-IN'),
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
        title="Subscription"
        subtitle="Manage your ApnaSpace SaaS plan, renewal cycle, and billing history."
        actions={
          <Link href="/owner/billing/plans">
            <Button rightIcon={<ArrowRight className="w-4 h-4" />}>View Plans</Button>
          </Link>
        }
      />

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading subscription..." />
      ) : (
        <>
          <Card>
            <CardHeader
              title="Current Plan"
              action={
                <Badge variant={sub?.status === 'ACTIVE' ? 'success' : 'brand'}>
                  {sub?.status || 'ACTIVE'}
                </Badge>
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <p className="text-xs text-ink-muted">Plan Name</p>
                <p className="text-lg font-bold text-ink mt-0.5">
                  {sub?.plan?.name || 'Starter'}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Billing Cycle</p>
                <p className="text-sm font-semibold text-ink mt-1">
                  {sub?.billingCycle || 'Monthly'}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Renewal Date</p>
                <p className="text-sm font-semibold text-ink mt-1">
                  {sub?.currentPeriodEnd
                    ? new Date(sub.currentPeriodEnd).toLocaleDateString('en-IN')
                    : 'Auto-renewing'}
                </p>
              </div>
            </div>
            <div className="mt-5 pt-4 border-t border-surface-border flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <CheckCircle2 className="w-4 h-4 text-status-available" />
                <span>Includes multi-property management, automated invoicing, and resident KYC.</span>
              </div>
              <Link href="/owner/billing/plans">
                <Button variant="secondary" size="sm" leftIcon={<ShieldCheck className="w-4 h-4" />}>
                  Upgrade or Change Plan
                </Button>
              </Link>
            </div>
          </Card>

          <Card padding="none" className="overflow-hidden">
            <div className="px-5 pt-5 pb-3">
              <CardHeader title="Platform Billing History" className="mb-0" />
            </div>
            <DataTable
              columns={columns}
              data={invoices}
              keyExtractor={(i) => i.id}
              emptyState={
                <div className="p-8 text-center text-xs text-ink-muted">
                  No subscription invoices yet.
                </div>
              }
            />
          </Card>
        </>
      )}
    </div>
  );
}
