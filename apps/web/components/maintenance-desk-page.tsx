'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Wrench,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  User,
  RefreshCw,
  X,
  Send,
  UserCog,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type CommentItem = {
  id: string;
  body: string;
  createdAt: string;
  user?: { id: string; email?: string | null; mobile?: string | null } | null;
};

type ComplaintStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED';

type ComplaintItem = {
  id: string;
  category: string;
  title: string;
  description: string;
  status: ComplaintStatus;
  createdAt: string;
  updatedAt: string;
  assignee?: { id: string; email?: string | null; mobile?: string | null } | null;
  resident?: {
    id: string;
    profile?: { fullName?: string | null } | null;
    user?: { email?: string | null; mobile?: string | null };
  };
  comments?: CommentItem[];
};

type AssigneeOption = {
  userId: string;
  role: string;
  email?: string | null;
  mobile?: string | null;
};

const SLA_HOURS: Record<string, number> = {
  Plumbing: 24,
  Electrical: 24,
  WiFi: 48,
  Cleaning: 72,
  default: 48,
};

function slaLabel(createdAt: string, category: string): { text: string; overdue: boolean } {
  const hours = SLA_HOURS[category] ?? SLA_HOURS.default;
  const created = new Date(createdAt).getTime();
  const deadline = created + hours * 60 * 60 * 1000;
  const remainingMs = deadline - Date.now();
  if (remainingMs <= 0) {
    const overdueH = Math.ceil(Math.abs(remainingMs) / (60 * 60 * 1000));
    return { text: `${overdueH}h past SLA`, overdue: true };
  }
  const leftH = Math.ceil(remainingMs / (60 * 60 * 1000));
  return { text: `${leftH}h left in SLA`, overdue: false };
}

function residentLabel(c: ComplaintItem): string {
  return (
    c.resident?.profile?.fullName ||
    c.resident?.user?.mobile ||
    c.resident?.user?.email ||
    'Resident'
  );
}

export function MaintenanceDeskPage({ title }: { title: string }) {
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [assignees, setAssignees] = useState<AssigneeOption[]>([]);
  const [filter, setFilter] = useState<'ALL' | ComplaintStatus>('ALL');
  const [selectedTicket, setSelectedTicket] = useState<ComplaintItem | null>(null);
  const [newComment, setNewComment] = useState('');
  const [statusDraft, setStatusDraft] = useState<ComplaintStatus>('OPEN');
  const [assigneeDraft, setAssigneeDraft] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const token = () =>
    typeof window !== 'undefined'
      ? localStorage.getItem('apnaspace_access_token') ?? undefined
      : undefined;

  const loadDesk = useCallback(async () => {
    setLoading(true);
    try {
      const statusQuery = filter === 'ALL' ? '' : `?status=${filter}`;
      const [listRes, assigneeRes] = await Promise.all([
        apiFetch<ComplaintItem[]>(`/complaints${statusQuery}`, { token: token() }),
        apiFetch<AssigneeOption[]>('/complaints/assignees', { token: token() }),
      ]);
      if (listRes.success && Array.isArray(listRes.data)) {
        setComplaints(listRes.data);
        setError(null);
      } else {
        setError(listRes.error?.message || 'Failed to load tickets');
      }
      if (assigneeRes.success && Array.isArray(assigneeRes.data)) {
        setAssignees(assigneeRes.data);
      }
    } catch {
      setError('Unable to contact server');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadDesk();
  }, [loadDesk]);

  useEffect(() => {
    if (selectedTicket) {
      setStatusDraft(selectedTicket.status);
      setAssigneeDraft(selectedTicket.assignee?.id ?? '');
    }
  }, [selectedTicket]);

  const openCount = useMemo(
    () => complaints.filter((c) => ['OPEN', 'ASSIGNED', 'IN_PROGRESS'].includes(c.status)).length,
    [complaints],
  );

  async function saveTicketUpdates() {
    if (!selectedTicket) return;
    setSaving(true);
    try {
      const res = await apiFetch<ComplaintItem>(`/complaints/${selectedTicket.id}`, {
        method: 'PATCH',
        token: token(),
        body: JSON.stringify({
          status: statusDraft,
          assigneeId: assigneeDraft || null,
        }),
      });
      if (res.success && res.data) {
        setSelectedTicket(res.data);
        setComplaints((prev) => prev.map((c) => (c.id === res.data!.id ? res.data! : c)));
      } else {
        setError(res.error?.message || 'Update failed');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAddComment() {
    if (!selectedTicket || !newComment.trim()) return;
    setSubmittingComment(true);
    try {
      const res = await apiFetch<CommentItem>(`/complaints/${selectedTicket.id}/comments`, {
        method: 'POST',
        token: token(),
        body: JSON.stringify({ body: newComment.trim() }),
      });
      if (res.success && res.data) {
        setSelectedTicket((prev) =>
          prev ? { ...prev, comments: [...(prev.comments ?? []), res.data!] } : prev,
        );
        setNewComment('');
      }
    } finally {
      setSubmittingComment(false);
    }
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Wrench className="h-7 w-7 text-brand" />
            {title}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Triage resident tickets, assign technicians, and track SLA timers.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-amber-700 bg-amber-50 px-3 py-1 rounded-full">
            {openCount} open
          </span>
          <button
            type="button"
            onClick={() => loadDesk()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(['ALL', 'OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              filter === f ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {f === 'ALL' ? 'All' : f.replace('_', ' ')}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <motionDiv className="lg:col-span-2 space-y-3 max-h-[70vh] overflow-y-auto">
          {loading && complaints.length === 0 ? (
            <p className="text-sm text-slate-500">Loading tickets…</p>
          ) : complaints.length === 0 ? (
            <p className="text-sm text-slate-500">No tickets in this view.</p>
          ) : (
            complaints.map((c) => {
              const sla = slaLabel(c.createdAt, c.category);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedTicket(c)}
                  className={`w-full text-left rounded-xl border p-4 transition ${
                    selectedTicket?.id === c.id
                      ? 'border-brand ring-1 ring-brand/30 bg-brand/5'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">{c.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {c.category} · {residentLabel(c)}
                      </p>
                    </div>
                    <span className="text-[10px] uppercase font-bold text-slate-500">{c.status}</span>
                  </div>
                  <p
                    className={`text-xs mt-2 flex items-center gap-1 ${
                      sla.overdue ? 'text-red-600' : 'text-slate-500'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    {sla.text}
                  </p>
                </button>
              );
            })
          )}
        </motionDiv>

        <div className="lg:col-span-3 rounded-xl border border-slate-200 bg-white p-5 min-h-[320px]">
          {!selectedTicket ? (
            <div className="flex h-full flex-col items-center justify-center text-slate-400">
              <AlertCircle className="h-10 w-10 mb-2" />
              <p className="text-sm">Select a ticket to triage</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{selectedTicket.title}</h2>
                  <p className="text-sm text-slate-500">
                    Filed by {residentLabel(selectedTicket)} ·{' '}
                    {new Date(selectedTicket.createdAt).toLocaleString()}
                  </p>
                </div>
                <button type="button" onClick={() => setSelectedTicket(null)} className="text-slate-400">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="text-sm text-slate-700 whitespace-pre-wrap">{selectedTicket.description}</p>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-slate-600">
                  Status
                  <select
                    value={statusDraft}
                    onChange={(e) => setStatusDraft(e.target.value as ComplaintStatus)}
                    className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  >
                    {(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const).map((s) => (
                      <option key={s} value={s}>
                        {s.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-600">
                  <span className="flex items-center gap-1">
                    <UserCog className="h-3.5 w-3.5" />
                    Assignee
                  </span>
                  <select
                    value={assigneeDraft}
                    onChange={(e) => setAssigneeDraft(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="">Unassigned</option>
                    {assignees.map((a) => (
                      <option key={a.userId} value={a.userId}>
                        {a.email || a.mobile || a.userId} ({a.role})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => saveTicketUpdates()}
                className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {saving ? 'Saving…' : 'Save assignment & status'}
              </button>

              <div className="border-t pt-4">
                <h3 className="text-sm font-semibold flex items-center gap-2 text-slate-800">
                  <MessageSquare className="h-4 w-4" />
                  Thread
                </h3>
                <div className="mt-3 space-y-2 max-h-40 overflow-y-auto">
                  {(selectedTicket.comments ?? []).map((cm) => (
                    <div key={cm.id} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {cm.user?.email || cm.user?.mobile || 'Staff'} ·{' '}
                        {new Date(cm.createdAt).toLocaleString()}
                      </p>
                      <p className="mt-1 text-slate-800">{cm.body}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Reply to resident…"
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={submittingComment || !newComment.trim()}
                    onClick={() => handleAddComment()}
                    className="rounded-lg bg-slate-900 px-3 py-2 text-white disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Wrapper to avoid importing motion in tests; plain div. */
function motionDiv(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} />;
}