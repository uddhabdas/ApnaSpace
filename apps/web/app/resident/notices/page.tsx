'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Bell,
  Clock,
  Building2,
  AlertTriangle,
  Info,
  Calendar,
  ChevronRight,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type NoticeItem = {
  id: string;
  title: string;
  body: string;
  category: string;
  createdAt: string;
};

export default function ResidentNoticesPage() {
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [selectedNotice, setSelectedNotice] = useState<NoticeItem | null>(null);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const token = () =>
    typeof window !== 'undefined'
      ? localStorage.getItem('apnaspace_access_token') ?? undefined
      : undefined;

  const loadNotices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<NoticeItem[]>('/residents/me/notices', {
        token: token(),
      });
      if (res.success && Array.isArray(res.data)) {
        setNotices(res.data);
        setError(null);
      } else {
        setError(res.error?.message || 'Failed to fetch notices');
      }
    } catch {
      setError('Unable to load notices from server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotices();
  }, [loadNotices]);

  const categories = ['ALL', ...Array.from(new Set(notices.map((n) => n.category)))];

  const filteredNotices = notices.filter(
    (n) => categoryFilter === 'ALL' || n.category === categoryFilter,
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            Notices & Announcements
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Official circulars, maintenance schedules, and building policies from your PG management
          </p>
        </div>

        <button
          onClick={loadNotices}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#0F172A] self-start sm:self-auto transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Category Pills */}
      {categories.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2 border-b border-[#E2E8F0]">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#1F4B99] text-white shadow-sm'
                  : 'bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Notices List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 bg-white rounded-2xl border border-[#E2E8F0] animate-pulse"
            />
          ))}
        </div>
      ) : filteredNotices.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-12 text-center shadow-subtle">
          <Bell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#0F172A]">No Notices Posted</h3>
          <p className="text-xs text-[#64748B] mt-1 max-w-sm mx-auto">
            Your property management has not published any active notices for your room or building
            recently.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredNotices.map((notice) => (
            <div
              key={notice.id}
              onClick={() => setSelectedNotice(notice)}
              className="p-5 sm:p-6 rounded-3xl border border-[#E2E8F0] bg-white shadow-subtle hover:border-[#1F4B99]/40 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-start justify-between gap-4 group"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-2xl bg-[#EEF4FF] text-[#1F4B99] flex items-center justify-center flex-shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-50 text-[#1F4B99]">
                      {notice.category}
                    </span>
                    <span className="text-[11px] text-[#64748B]">
                      {new Date(notice.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#0F172A] mt-1 group-hover:text-[#1F4B99] transition-colors">
                    {notice.title}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-1 line-clamp-2 leading-relaxed">
                    {notice.body}
                  </p>
                </div>
              </div>

              <span className="text-xs font-semibold text-[#1F4B99] flex items-center gap-1 self-end sm:self-center flex-shrink-0">
                <span>Read Full</span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Notice Detail Modal */}
      {selectedNotice && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-float max-w-lg w-full p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1F4B99]">
                {selectedNotice.category}
              </span>
              <span className="text-xs text-[#64748B]">
                {new Date(selectedNotice.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
            </div>

            <div className="mt-5 space-y-4">
              <h2 className="text-lg font-bold text-[#0F172A] leading-snug">
                {selectedNotice.title}
              </h2>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs sm:text-sm text-[#0F172A] leading-relaxed whitespace-pre-wrap">
                {selectedNotice.body}
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedNotice(null)}
                className="px-5 py-2.5 rounded-xl bg-[#1F4B99] text-white text-xs font-bold hover:bg-[#163875] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
