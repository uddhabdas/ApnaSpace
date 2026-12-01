'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Wrench,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  User,
  ChevronRight,
  RefreshCw,
  X,
  Send,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type CommentItem = {
  id: string;
  body: string;
  createdAt: string;
  user?: {
    id: string;
    email?: string | null;
    mobile?: string | null;
  } | null;
};

type ComplaintItem = {
  id: string;
  category: string;
  title: string;
  description: string;
  status: 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  createdAt: string;
  assignee?: {
    id: string;
    email?: string | null;
    mobile?: string | null;
  } | null;
  comments?: CommentItem[];
};

export default function MaintenanceListPage() {
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'IN_PROGRESS' | 'RESOLVED'>('ALL');
  const [selectedTicket, setSelectedTicket] = useState<ComplaintItem | null>(null);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const token = () =>
    typeof window !== 'undefined'
      ? localStorage.getItem('apnaspace_access_token') ?? undefined
      : undefined;

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<ComplaintItem[]>('/residents/me/complaints', {
        token: token(),
      });
      if (res.success && Array.isArray(res.data)) {
        setComplaints(res.data);
        setError(null);
      } else {
        setError(res.error?.message || 'Failed to fetch maintenance requests');
      }
    } catch {
      setError('Unable to contact server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  async function handleAddComment() {
    if (!selectedTicket || !newComment.trim()) return;
    setSubmittingComment(true);

    try {
      const res = await apiFetch<CommentItem>(
        `/residents/me/complaints/${selectedTicket.id}/comments`,
        {
          method: 'POST',
          token: token(),
          body: JSON.stringify({ body: newComment.trim() }),
        },
      );

      if (res.success && res.data) {
        setSelectedTicket((prev) =>
          prev
            ? {
                ...prev,
                comments: [...(prev.comments || []), res.data],
              }
            : null,
        );
        setNewComment('');
        await loadComplaints();
      }
    } catch {
      // Ignore or display toast
    } finally {
      setSubmittingComment(false);
    }
  }

  const filteredTickets = complaints.filter((t) => {
    if (filter === 'OPEN') return t.status === 'OPEN' || t.status === 'ASSIGNED';
    if (filter === 'IN_PROGRESS') return t.status === 'IN_PROGRESS';
    if (filter === 'RESOLVED') return t.status === 'RESOLVED' || t.status === 'CLOSED';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            Maintenance Requests
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Track repairs, plumbing, electrical, and room service tickets
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadComplaints}
            className="p-2.5 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-[#0F172A] transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <Link
            href="/resident/maintenance/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Raise New Ticket</span>
          </Link>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex gap-2 border-b border-[#E2E8F0] pb-3 overflow-x-auto">
        {(['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              filter === tab
                ? 'bg-[#1F4B99] text-white shadow-sm'
                : 'bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            {tab === 'ALL'
              ? `All (${complaints.length})`
              : tab === 'OPEN'
              ? `Open (${complaints.filter((c) => c.status === 'OPEN' || c.status === 'ASSIGNED').length})`
              : tab === 'IN_PROGRESS'
              ? `In Progress (${complaints.filter((c) => c.status === 'IN_PROGRESS').length})`
              : `Resolved (${complaints.filter((c) => c.status === 'RESOLVED' || c.status === 'CLOSED').length})`}
          </button>
        ))}
      </div>

      {/* Ticket List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 bg-white rounded-2xl border border-[#E2E8F0] animate-pulse"
            />
          ))}
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center shadow-subtle">
          <Wrench className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#0F172A]">No Maintenance Requests</h3>
          <p className="text-xs text-[#64748B] mt-1 max-w-sm mx-auto">
            Everything seems to be working smoothly! If you need any repairs or room maintenance,
            raise a request anytime.
          </p>
          <Link
            href="/resident/maintenance/new"
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1F4B99] text-white text-xs font-semibold hover:bg-[#163875] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Raise Maintenance Ticket</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTickets.map((ticket) => (
            <div
              key={ticket.id}
              onClick={() => setSelectedTicket(ticket)}
              className="p-4 sm:p-5 rounded-2xl border border-[#E2E8F0] bg-white shadow-subtle hover:border-[#1F4B99]/40 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                    ticket.status === 'RESOLVED' || ticket.status === 'CLOSED'
                      ? 'bg-emerald-50 text-emerald-600'
                      : ticket.status === 'IN_PROGRESS'
                      ? 'bg-blue-50 text-blue-600'
                      : 'bg-amber-50 text-amber-600'
                  }`}
                >
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#0F172A]">{ticket.title}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        ticket.status === 'RESOLVED' || ticket.status === 'CLOSED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : ticket.status === 'IN_PROGRESS'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {ticket.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-1 line-clamp-2">
                    {ticket.description}
                  </p>
                  <div className="flex items-center gap-3 mt-2 text-[11px] text-[#64748B]">
                    <span className="font-semibold text-[#0F172A]">{ticket.category}</span>
                    <span>•</span>
                    <span>
                      {new Date(ticket.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    {ticket.assignee && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-1 text-[#1F4B99]">
                          <User className="w-3 h-3" />
                          <span>Staff Assigned</span>
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                <span className="text-xs font-semibold text-[#1F4B99] flex items-center gap-1">
                  <span>View Details</span>
                  <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Ticket Details & Comments Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-float max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">Ticket Details</h2>
                  <p className="text-xs text-[#64748B]">#{selectedTicket.id.slice(0, 8)}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                className="p-1 rounded-lg text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  Category: {selectedTicket.category}
                </span>
                <h3 className="text-base font-bold text-[#0F172A] mt-0.5">
                  {selectedTicket.title}
                </h3>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-[#0F172A] whitespace-pre-wrap leading-relaxed">
                {selectedTicket.description}
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-b border-[#E2E8F0] py-3">
                <div>
                  <p className="text-[#64748B] font-medium">Status</p>
                  <p className="font-bold text-[#0F172A] mt-0.5">{selectedTicket.status}</p>
                </div>
                <div>
                  <p className="text-[#64748B] font-medium">Reported Date</p>
                  <p className="font-bold text-[#0F172A] mt-0.5">
                    {new Date(selectedTicket.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              {/* Comments Timeline */}
              <div className="pt-2">
                <h4 className="font-bold text-[#0F172A] mb-3 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#1F4B99]" />
                  <span>Updates & Discussion</span>
                </h4>

                <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                  {selectedTicket.comments && selectedTicket.comments.length > 0 ? (
                    selectedTicket.comments.map((c) => (
                      <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                        <div className="flex items-center justify-between text-[11px] text-[#64748B] mb-1">
                          <span className="font-semibold text-[#0F172A]">
                            {c.user?.email || c.user?.mobile || 'Staff / Resident'}
                          </span>
                          <span>
                            {new Date(c.createdAt).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-[#0F172A] leading-relaxed">{c.body}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-[#64748B]">No comments or updates posted yet.</p>
                  )}
                </div>

                {/* Add Comment Input */}
                <div className="mt-4 flex gap-2">
                  <input
                    type="text"
                    placeholder="Write a message or update..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddComment();
                    }}
                    className="flex-1 p-2.5 rounded-xl border border-[#E2E8F0] text-xs bg-white text-[#0F172A]"
                  />
                  <button
                    onClick={handleAddComment}
                    disabled={submittingComment || !newComment.trim()}
                    className="px-4 py-2.5 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white text-xs font-bold transition-colors disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
