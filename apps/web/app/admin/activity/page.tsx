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
    <div className="p-6 md:p-10 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand">Audit Trail</span>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Platform Activity Stream</h1>
          <p className="text-xs text-slate-400 mt-1">
            Tamper-evident system activity and administrative governance events across the tenant fleet.
          </p>
        </div>

        <button
          type="button"
          onClick={loadActivity}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-900 transition"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Log Feed */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500">Loading platform activity logs...</div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">No platform activity recorded yet.</div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {logs.map((log) => (
              <div key={log.id} className="p-4 hover:bg-slate-900/40 transition text-xs space-y-1.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white font-mono text-[11px] bg-slate-800 px-2 py-0.5 rounded">
                      {log.action}
                    </span>
                    <span className="text-slate-400">
                      on <span className="font-semibold text-slate-200">{log.entityType}</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">({log.entityId})</span>
                  </div>

                  <span className="text-[11px] text-slate-500">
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

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    Actor User: <span className="font-mono text-slate-300">{log.actorUserId || 'Platform/System'}</span>
                    {log.tenantId && (
                      <span className="ml-3">
                        Tenant ID: <span className="font-mono text-slate-300">{log.tenantId}</span>
                      </span>
                    )}
                  </span>
                </div>

                {log.metadata && Object.keys(log.metadata).length > 0 && (
                  <pre className="mt-1 rounded-lg bg-slate-900/80 p-2 font-mono text-[10px] text-slate-400 overflow-x-auto">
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
          className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-900 disabled:opacity-40"
        >
          Previous
        </button>
        <span className="text-xs text-slate-400">Page {page}</span>
        <button
          type="button"
          onClick={() => setPage((p) => p + 1)}
          className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-900"
        >
          Next
        </button>
      </div>
    </div>
  );
}
