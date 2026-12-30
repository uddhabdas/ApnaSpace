'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { Wallet, CheckCircle2, Clock, XCircle, Plus, AlertCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { DashboardStatCard } from '@/components/owner/DashboardStatCard';
import { PaymentStatusBadge } from '@/components/owner/PaymentStatusBadge';

type PaymentStats = {
  totalCollectedPaise: number;
  successfulCount: number;
  pendingCount: number;
  failedCount: number;
};

type PaymentRow = {
  id: string;
  amountPaise: number;
  status: string;
  method: string;
  transactionId?: string | null;
  paidAt?: string | null;
  createdAt: string;
  invoice?: {
    number?: string;
    stay?: {
      resident?: {
        mobile?: string;
        profile?: { fullName?: string | null };
      };
    };
  };
};

export default function PaymentCollectionsPage() {
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [items, setItems] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Record Manual Payment Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [invoiceId, setInvoiceId] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [method, setMethod] = useState('UPI');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, listRes] = await Promise.all([
        apiFetch<PaymentStats>('/payments/stats'),
        apiFetch<PaymentRow[]>('/payments?limit=100'),
      ]);
      if (statsRes.success && statsRes.data) setStats(statsRes.data);
      if (listRes.success && Array.isArray(listRes.data)) setItems(listRes.data);
    } catch {
      setError('Unable to load payment collections.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    return items.filter((p) => {
      const name = p.invoice?.stay?.resident?.profile?.fullName || p.invoice?.stay?.resident?.mobile || '';
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        name.toLowerCase().includes(q) ||
        (p.transactionId && p.transactionId.toLowerCase().includes(q)) ||
        (p.invoice?.number && p.invoice.number.toLowerCase().includes(q));
      const matchesStatus = statusFilter === 'ALL' || p.status.toUpperCase() === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [items, searchQuery, statusFilter]);

  async function recordManualPayment(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await apiFetch('/payments/manual', {
      method: 'POST',
      body: JSON.stringify({
        invoiceId: invoiceId.trim(),
        amountPaise: Math.round(Number(amountRupees) * 100),
        method,
      }),
    });
    setSubmitting(false);
    if (!res.success) {
      setError(res.error?.message || 'Failed to record payment');
      return;
    }
    setSuccess('Manual payment recorded.');
    setModalOpen(false);
    setInvoiceId('');
    setAmountRupees('');
    await loadData();
  }

  const columns: DataTableColumn<PaymentRow>[] = [
    {
      key: 'tx',
      header: 'Transaction ID',
      render: (p) => (
        <span className="font-mono text-xs text-ink">
          {p.transactionId || p.id.slice(0, 10)}
        </span>
      ),
    },
    {
      key: 'resident',
      header: 'Resident',
      render: (p) => (
        <span className="text-xs font-semibold text-ink">
          {p.invoice?.stay?.resident?.profile?.fullName || p.invoice?.stay?.resident?.mobile || 'Resident'}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (p) => (
        <span className="font-semibold text-ink">
          ₹{Math.round((p.amountPaise || 0) / 100).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'method',
      header: 'Method',
      render: (p) => <span className="text-xs text-ink-muted">{p.method || 'UPI'}</span>,
    },
    {
      key: 'date',
      header: 'Date',
      render: (p) =>
        new Date(p.paidAt || p.createdAt).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => <PaymentStatusBadge status={p.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payment Collections"
        subtitle="Track rent collections, UPI/card transactions, and manual receipts."
        actions={
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>
            Record Payment
          </Button>
        }
      />

      {success && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading payment collections..." />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <DashboardStatCard
              label="Total Collections"
              value={`₹${Math.round((stats?.totalCollectedPaise || 0) / 100).toLocaleString('en-IN')}`}
              icon={Wallet}
              tone="brand"
            />
            <DashboardStatCard
              label="Successful"
              value={stats?.successfulCount ?? items.filter((i) => i.status === 'SUCCESS' || i.status === 'PAID').length}
              icon={CheckCircle2}
              tone="success"
            />
            <DashboardStatCard
              label="Pending"
              value={stats?.pendingCount ?? items.filter((i) => i.status === 'PENDING').length}
              icon={Clock}
              tone="warning"
            />
            <DashboardStatCard
              label="Failed"
              value={stats?.failedCount ?? items.filter((i) => i.status === 'FAILED').length}
              icon={XCircle}
              tone="danger"
            />
          </div>

          <Card padding="none" className="overflow-hidden">
            <div className="p-4 border-b border-surface-border flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1">
                <SearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="Search transaction ID or resident..."
                />
              </div>
              <div className="sm:w-44">
                <Select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="ALL">All Status</option>
                  <option value="SUCCESS">Successful</option>
                  <option value="PENDING">Pending</option>
                  <option value="FAILED">Failed</option>
                </Select>
              </div>
            </div>

            <DataTable
              columns={columns}
              data={filtered}
              keyExtractor={(p) => p.id}
              emptyState={
                <div className="p-6">
                  <EmptyState
                    icon={<Wallet className="w-5 h-5" />}
                    title="No payment transactions"
                    description="Rent payments and manual collections will appear here."
                  />
                </div>
              }
            />
          </Card>
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Manual Payment"
        subtitle="Log a cash, UPI, or bank transfer payment against an invoice."
      >
        <form onSubmit={recordManualPayment} className="space-y-4">
          <Input
            label="Invoice ID"
            required
            value={invoiceId}
            onChange={(e) => setInvoiceId(e.target.value)}
            placeholder="Paste invoice ID"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Amount (₹)"
              type="number"
              min={1}
              required
              value={amountRupees}
              onChange={(e) => setAmountRupees(e.target.value)}
            />
            <Select label="Method" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="UPI">UPI</option>
              <option value="CASH">Cash</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Save Payment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
