'use client';

import { useEffect, useState } from 'react';
import { Wrench, Users, Utensils, FileText, AlertCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { LoadingState } from '@/components/ui/LoadingState';
import { DashboardStatCard } from '@/components/owner/DashboardStatCard';

export default function OperationsPage() {
  const [messPlans, setMessPlans] = useState<any[]>([]);
  const [visitors, setVisitors] = useState<any[]>([]);
  const [maintenance, setMaintenance] = useState<any[]>([]);
  const [agreements, setAgreements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const [mRes, vRes, tRes, aRes] = await Promise.all([
          apiFetch<any>('/operations/mess/plans'),
          apiFetch<any>('/operations/visitors'),
          apiFetch<any>('/operations/maintenance'),
          apiFetch<any>('/operations/agreements'),
        ]);
        if (mRes.success) setMessPlans(Array.isArray(mRes.data?.data) ? mRes.data.data : Array.isArray(mRes.data) ? mRes.data : []);
        if (vRes.success) setVisitors(Array.isArray(vRes.data?.data) ? vRes.data.data : Array.isArray(vRes.data) ? vRes.data : []);
        if (tRes.success) setMaintenance(Array.isArray(tRes.data?.data) ? tRes.data.data : Array.isArray(tRes.data) ? tRes.data : []);
        if (aRes.success) setAgreements(Array.isArray(aRes.data?.data) ? aRes.data.data : Array.isArray(aRes.data) ? aRes.data : []);
      } catch {
        setError('Unable to load operations overview.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const openMaintenance = maintenance.filter((m) => m.status !== 'RESOLVED' && m.status !== 'CLOSED');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations"
        subtitle="Track maintenance requests, visitor logs, mess plans, and agreements."
      />

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading operations..." />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <DashboardStatCard
              label="Open Maintenance"
              value={openMaintenance.length}
              icon={Wrench}
              tone="warning"
            />
            <DashboardStatCard
              label="Visitor Logs"
              value={visitors.length}
              icon={Users}
              tone="info"
            />
            <DashboardStatCard
              label="Mess Plans"
              value={messPlans.length}
              icon={Utensils}
              tone="success"
            />
            <DashboardStatCard
              label="Agreements"
              value={agreements.length}
              icon={FileText}
              tone="brand"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <CardHeader title="Maintenance Requests" subtitle="Recent tickets requiring attention" />
              {maintenance.length === 0 ? (
                <p className="text-xs text-ink-muted py-6 text-center">No maintenance requests.</p>
              ) : (
                <div className="space-y-3">
                  {maintenance.slice(0, 6).map((m: any) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-surface-border"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink truncate">
                          {m.title || m.category || 'Maintenance Request'}
                        </p>
                        <p className="text-[11px] text-ink-muted truncate">
                          {m.description || '—'}
                        </p>
                      </div>
                      <Badge variant={m.status === 'RESOLVED' ? 'success' : 'warning'}>
                        {m.status || 'OPEN'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <CardHeader title="Recent Visitors" subtitle="Property visitor log" />
              {visitors.length === 0 ? (
                <p className="text-xs text-ink-muted py-6 text-center">No visitor entries logged.</p>
              ) : (
                <div className="space-y-3">
                  {visitors.slice(0, 6).map((v: any) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-surface-border"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink truncate">
                          {v.visitorName || v.name || 'Visitor'}
                        </p>
                        <p className="text-[11px] text-ink-muted truncate">
                          {v.purpose || 'Guest visit'}
                        </p>
                      </div>
                      <Badge variant="neutral">{v.status || 'LOGGED'}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
