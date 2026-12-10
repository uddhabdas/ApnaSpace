'use client';

import Link from 'next/link';
import { ArrowRight, Lock, Users } from 'lucide-react';
import { CommunityFeed } from '@/components/growth/community-feed';

export default function ResidentCommunityPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-[#1F4B99] to-[#163875] rounded-3xl p-6 sm:p-8 text-white shadow-card">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-medium mb-3">
          <Users className="w-3.5 h-3.5" />
          <span>Co-Living Community</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Resident community</h1>
        <p className="mt-2 text-xs sm:text-sm text-blue-100/90 leading-relaxed max-w-xl">
          Announcements, polls, and notices from your property — no peer phone numbers exposed.
        </p>
      </div>

      <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1F4B99] flex items-center justify-center flex-shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">Official notices</h3>
            <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed max-w-xl">
              For compliance and billing documents, use verified property notices.
            </p>
          </div>
        </div>
        <Link
          href="/resident/notices"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1F4B99] text-white text-xs font-semibold"
        >
          View notices
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <CommunityFeed />
    </div>
  );
}