'use client';

import { useCallback, useEffect, useState } from 'react';
import { Receipt, Plus, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';

type RentPlan = {
  id: string;
  name: string;
  rentPaise: number;
  depositPaise: number;
  cycle: string;
  status?: string;
};

export function RentPlansPage() {
  const [items, setItems] = useState<RentPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [rentRupees, setRentRupees] = useState('8500');
  const [depositRupees, setDepositRupees] = useState('8500');
  const [cycle, setCycle] = useState('MONTHLY');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const token = () =>
    typeof window !== 'undefined'
      ? localStorage.getItem('apnaspace_access_token') ?? undefined
      : undefined;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<RentPlan[]>('/rent-plans', { token: token() });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load rent plans');
        return;
      }
      setItems(Array.isArray(res.data) ? res.data : []);
      setError(null);
    } catch {
      setError('Unable to reach API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createPlan(e: React.FormEvent) {
    e.preventDefault();
    const rentPaise = Math.round(Number(rentRupees) * 100);
    const depositPaise = Math.round(Number(depositRupees) * 100);
    if (!name.trim() || Number.isNaN(rentPaise) || Number.isNaN(depositPaise)) {
      setError('Please enter a valid plan name and amounts.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    const res = await apiFetch('/rent-plans', {
      method: 'POST',
      token: token(),
      body: JSON.stringify({ name: name.trim(), rentPaise, depositPaise, cycle }),
    });

    setIsSubmitting(false);
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to create rent plan');
      return;
    }

    setSuccess(`Rent plan "${name.trim()}" created.`);
    setName('');
    setModalOpen(false);
    await load();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rent Plans"
        subtitle="Configure standard monthly rent and security deposit templates."
        actions={
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>
            Create Rent Plan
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
        <LoadingState label="Loading rent plans..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Receipt className="w-5 h-5" />}
          title="No rent plans configured"
          description="Create reusable rent & deposit plans to quickly onboard residents."
          action={
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>
              Create Rent Plan
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((plan) => (
            <Card key={plan.id} hover className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-[#0F172A]">{plan.name}</h3>
                  <Badge variant="success">{plan.status || 'Active'}</Badge>
                </div>
                <p className="text-xs text-[#64748B] mt-1">Billing Cycle: {plan.cycle}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#E2E8F0]">
                <div>
                  <p className="text-[11px] text-[#64748B]">Monthly Rent</p>
                  <p className="text-lg font-bold text-[#0F172A]">
                    ₹{Math.round(plan.rentPaise / 100).toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#64748B]">Security Deposit</p>
                  <p className="text-lg font-bold text-[#0F172A]">
                    ₹{Math.round(plan.depositPaise / 100).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Rent Plan"
        subtitle="Define monthly rent, deposit, and billing frequency."
      >
        <form onSubmit={createPlan} className="space-y-4">
          <Input
            label="Plan Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Double Sharing AC"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Monthly Rent (₹)"
              type="number"
              min={0}
              required
              value={rentRupees}
              onChange={(e) => setRentRupees(e.target.value)}
            />
            <Input
              label="Security Deposit (₹)"
              type="number"
              min={0}
              required
              value={depositRupees}
              onChange={(e) => setDepositRupees(e.target.value)}
            />
          </div>
          <Select label="Billing Cycle" value={cycle} onChange={(e) => setCycle(e.target.value)}>
            <option value="MONTHLY">Monthly</option>
            <option value="QUARTERLY">Quarterly</option>
          </Select>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Save Plan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
