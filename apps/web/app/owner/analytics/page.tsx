'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  LineChart,
  Bed,
  IndianRupee,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LoadingState } from '@/components/ui/LoadingState';
import { EmptyState } from '@/components/ui/EmptyState';
import { DashboardStatCard } from '@/components/owner/DashboardStatCard';

type OccupancyMartData = {
  summary?: {
    totalBeds: number;
    occupiedBeds: number;
    availableBeds?: number;
    maintenanceBeds?: number;
    occupancyRate: number;
  };
  timeline?: Array<{
    date: string;
    occupiedCount?: number;
    occupied?: number;
    totalBeds?: number;
    total?: number;
    occupancyRate?: number;
    rate?: number;
  }>;
};

type CollectionsMartData = {
  summary?: {
    totalCollectedPaise: number;
    totalBilledPaise: number;
    totalBilledRupees?: number;
    totalCollectedRupees?: number;
    gapRupees?: number;
    collectionRate: number;
    overduePaise?: number;
  };
};

type ReconciliationData = {
  reconciled: boolean;
  moneyCheck?: { passed: boolean; status: string; details?: Record<string, any> };
  bedCheck?: { passed: boolean; status: string; details?: Record<string, any> };
  reconciledAt?: string;
};

type AnomalySignalItem = {
  id: string;
  signalType: string;
  severity: string;
  message: string;
  detectedAt: string;
};

export default function OwnerAnalyticsPage() {
  const [occData, setOccData] = useState<OccupancyMartData | null>(null);
  const [colData, setColData] = useState<CollectionsMartData | null>(null);
  const [reconciliation, setReconciliation] = useState<ReconciliationData | null>(null);
  const [anomalies, setAnomalies] = useState<AnomalySignalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [occRes, colRes, anomRes, recRes] = await Promise.all([
        apiFetch<OccupancyMartData>('/owner/analytics/occupancy'),
        apiFetch<CollectionsMartData>('/owner/analytics/collections'),
        apiFetch<AnomalySignalItem[]>('/owner/analytics/anomalies'),
        apiFetch<ReconciliationData>('/owner/analytics/reconciliation'),
      ]);
      if (occRes.success && occRes.data) setOccData(occRes.data);
      if (colRes.success && colRes.data) setColData(colRes.data);
      if (anomRes.success && Array.isArray(anomRes.data)) setAnomalies(anomRes.data);
      if (recRes.success && recRes.data) setReconciliation(recRes.data);
    } catch {
      setError('Unable to load analytics data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  async function resolveAnomaly(id: string) {
    const res = await apiFetch(`/owner/analytics/anomalies/${id}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ notes: 'Resolved by owner' }),
    });
    if (res.success) {
      await loadAnalytics();
    }
  }

  const gapRupees =
    colData?.summary?.gapRupees ??
    Math.round(
      Math.max(
        0,
        (colData?.summary?.totalBilledPaise ?? 0) - (colData?.summary?.totalCollectedPaise ?? 0),
      ) / 100,
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        subtitle="Business-focused occupancy trends, rent collections, OLTP reconciliation, and anomaly signals."
        actions={
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />}
            onClick={() => {
              setRefreshing(true);
              void loadAnalytics();
            }}
          >
            Refresh Marts
          </Button>
        }
      />

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading analytics..." />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <DashboardStatCard
              label="Occupancy Rate"
              value={`${Math.round(occData?.summary?.occupancyRate ?? 0)}%`}
              subtext={`${occData?.summary?.occupiedBeds ?? 0} / ${occData?.summary?.totalBeds ?? 0} beds`}
              icon={Bed}
              tone="brand"
            />
            <DashboardStatCard
              label="Total Collected"
              value={`₹${Math.round((colData?.summary?.totalCollectedPaise ?? 0) / 100).toLocaleString('en-IN')}`}
              icon={IndianRupee}
              tone="success"
            />
            <DashboardStatCard
              label="Collection Rate"
              value={`${Math.round(colData?.summary?.collectionRate ?? 0)}%`}
              icon={LineChart}
              tone="info"
            />
            <DashboardStatCard
              label="Collection Gap"
              value={`₹${gapRupees.toLocaleString('en-IN')}`}
              subtext="Issued vs collected (30d)"
              icon={AlertTriangle}
              tone="warning"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <Card>
                <CardHeader title="Occupancy Trend" subtitle="Recent occupancy snapshots" />
                {occData?.timeline && occData.timeline.length > 0 ? (
                  <div className="space-y-3">
                    {occData.timeline.slice(-6).map((pt) => {
                      const occupied = pt.occupiedCount ?? pt.occupied ?? 0;
                      const total = pt.totalBeds ?? pt.total ?? 0;
                      const rate = pt.occupancyRate ?? pt.rate ?? 0;
                      return (
                        <div key={pt.date} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-ink-muted">{pt.date}</span>
                            <span className="font-semibold text-ink tabular-nums">
                              {occupied}/{total} ({Math.round(rate)}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full bg-brand rounded-full transition-all duration-300"
                              style={{ width: `${Math.min(100, Math.round(rate))}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    icon={<LineChart className="w-5 h-5" />}
                    title="No trend data yet"
                    description="Occupancy snapshots will appear as daily metrics are recorded."
                  />
                )}
              </Card>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <Card>
                <CardHeader title="Operational Signals" subtitle="Active anomalies requiring review" />
                {anomalies.length === 0 ? (
                  <EmptyState
                    icon={<CheckCircle2 className="w-5 h-5" />}
                    title="All clear"
                    description="No active occupancy or collection anomalies detected."
                  />
                ) : (
                  <div className="space-y-3">
                    {anomalies.map((a) => (
                      <div
                        key={a.id}
                        className="p-3 rounded-xl border border-surface-border bg-surface flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Badge variant={a.severity === 'HIGH' || a.severity === 'CRITICAL' ? 'danger' : 'warning'}>
                              {a.severity}
                            </Badge>
                            <span className="text-[11px] text-ink-muted">{a.signalType}</span>
                          </div>
                          <p className="text-xs font-medium text-ink mt-1">{a.message}</p>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => void resolveAnomaly(a.id)}>
                          Resolve
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* OLTP Reconciliation Card (PDF Section 10) */}
              {reconciliation && (
                <Card>
                  <CardHeader
                    title="OLTP Reconciliation"
                    subtitle="Warehouse facts verified against live OLTP"
                    action={
                      <Badge variant={reconciliation.reconciled ? 'success' : 'danger'} dot>
                        {reconciliation.reconciled ? 'Reconciled' : 'Drift Detected'}
                      </Badge>
                    }
                  />
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-surface border border-surface-border">
                      <div className="flex items-center gap-1.5 font-semibold text-ink">
                        <ShieldCheck className="w-3.5 h-3.5 text-brand" />
                        <span>Money Ledger</span>
                      </div>
                      <p className="mt-1 text-[11px] text-ink-muted">
                        {reconciliation.moneyCheck?.passed
                          ? '100% matched with OLTP'
                          : `Drift: ₹${Math.round(Math.abs(reconciliation.moneyCheck?.details?.driftPaise || 0) / 100)}`}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-surface border border-surface-border">
                      <div className="flex items-center gap-1.5 font-semibold text-ink">
                        <Bed className="w-3.5 h-3.5 text-brand" />
                        <span>Bed Snapshot</span>
                      </div>
                      <p className="mt-1 text-[11px] text-ink-muted">
                        {reconciliation.bedCheck?.passed
                          ? '100% matched with OLTP'
                          : `Drift: ${reconciliation.bedCheck?.details?.drift || 0} beds`}
                      </p>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
