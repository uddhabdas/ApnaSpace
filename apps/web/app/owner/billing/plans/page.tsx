'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LoadingState } from '@/components/ui/LoadingState';

type PlanItem = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  monthlyPricePaise: number;
  annualPricePaise?: number | null;
  features?: string[];
};

export default function SubscriptionPlansPage() {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [currentPlanCode, setCurrentPlanCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let plansRes = await apiFetch<PlanItem[]>('/owner/billing/plans');
      if (!plansRes.success || !Array.isArray(plansRes.data)) {
        plansRes = await apiFetch<PlanItem[]>('/subscriptions/plans');
      }
      const billingRes = await apiFetch<any>('/owner/billing');

      if (plansRes.success && Array.isArray(plansRes.data)) {
        setPlans(plansRes.data);
      }
      if (billingRes.success && billingRes.data?.subscription?.plan?.code) {
        setCurrentPlanCode(billingRes.data.subscription.plan.code);
      }
    } catch {
      setError('Unable to load subscription plans.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  async function handleSelectPlan(plan: PlanItem) {
    setSwitchingId(plan.id);
    setError(null);
    setSuccess(null);
    const res = await apiFetch('/owner/billing/upgrade', {
      method: 'POST',
      body: JSON.stringify({ planId: plan.id, planCode: plan.code }),
    });
    setSwitchingId(null);
    if (!res.success) {
      setError(res.error?.message || 'Unable to change plan');
      return;
    }
    setSuccess(`Switched to ${plan.name} plan.`);
    await loadPlans();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={
          <Link
            href="/owner/billing"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Subscription</span>
          </Link>
        }
        title="Subscription Plans"
        subtitle="Compare tiers and upgrade your ApnaSpace workspace."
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
        <LoadingState label="Loading plans..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan) => {
            const isCurrent = currentPlanCode === plan.code;
            return (
              <Card
                key={plan.id}
                className={`flex flex-col justify-between gap-5 ${
                  isCurrent ? 'border-brand ring-2 ring-brand/15' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-ink">{plan.name}</h3>
                    {isCurrent && <Badge variant="brand">Current Plan</Badge>}
                  </div>
                  {plan.description && (
                    <p className="text-xs text-ink-muted mt-1">{plan.description}</p>
                  )}
                  <p className="mt-4 text-2xl font-bold text-ink">
                    ₹{Math.round((plan.monthlyPricePaise || 0) / 100).toLocaleString('en-IN')}
                    <span className="text-xs font-normal text-ink-muted"> / month</span>
                  </p>
                  {plan.features && plan.features.length > 0 && (
                    <ul className="mt-4 space-y-2 border-t border-surface-border pt-4">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-center gap-2 text-xs text-ink">
                          <Check className="w-3.5 h-3.5 text-status-available shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <Button
                  variant={isCurrent ? 'outline' : 'primary'}
                  disabled={isCurrent}
                  loading={switchingId === plan.id}
                  onClick={() => void handleSelectPlan(plan)}
                >
                  {isCurrent ? 'Active Plan' : 'Upgrade to Plan'}
                </Button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
