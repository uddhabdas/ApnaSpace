'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { History, Activity, ShieldAlert, ArrowLeft, RefreshCw } from 'lucide-react';
import { apiFetch } from '@/lib/api';

type AuditLogItem = {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorUserId?: string;
  tenantId?: string;
  createdAt: string;
  metadata?: Record<string, unknown>;
};

export default function AdminActivityPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const token = () => (typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') ?? undefined : undefined);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<AuditLogItem[]>(`/platform/activity?limit=50&page=${page}`, {
        token: token(),
      });
      if (!res.success) {
        setError(res.error?.message || 'Failed to load activity logs');
        return;
      }
      setLogs(res.data);
    } catch {
      setError('Connection to platform activity endpoint failed');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-subtle">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Audit Trail</span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight">Platform Activity Stream</h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Tamper-evident system activity and administrative governance events across the tenant fleet.
          </p>
        </div>

        <button
          type="button"
          onClick={loadActivity}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 shadow-subtle transition"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-blue-600 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Log Feed */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-subtle">
        {loading ? (
          <div className="p-10 text-center text-xs text-[#64748B]">Loading platform activity logs...</div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#64748B]">No platform activity recorded yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {logs.map((log) => (
              <div key={log.id} className="p-4 hover:bg-slate-50 transition text-xs space-y-1.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-blue-700 font-mono text-[11px] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                      {log.action}
                    </span>
                    <span className="text-[#64748B]">
                      on <span className="font-semibold text-[#0F172A]">{log.entityType}</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">({log.entityId})</span>
                  </div>

                  <span className="text-[11px] text-[#64748B]">
                    {new Date(log.createdAt).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                  <span>
                    Actor User: <span className="font-mono font-medium text-[#0F172A]">{log.actorUserId || 'Platform/System'}</span>
                    {log.tenantId && (
                      <span className="ml-3">
                        Tenant ID: <span className="font-mono text-[#0F172A]">{log.tenantId}</span>
                      </span>
                    )}
                  </span>
                </div>

                {log.metadata && Object.keys(log.metadata).length > 0 && (
                  <pre className="mt-1 rounded-lg bg-slate-50 border border-slate-200 p-2 font-mono text-[10px] text-slate-700 overflow-x-auto">
                    {JSON.stringify(log.metadata, null, 2)}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      <div className="flex items-center justify-center gap-3 pt-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-40 shadow-subtle"
        >
          Previous
        </button>
        <span className="text-xs text-[#64748B]">Page {page}</span>
        <button
          type="button"
          onClick={() => setPage((p) => p + 1)}
          className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 shadow-subtle"
        >
          Next
        </button>
      </div>
    </div>
  );
}
