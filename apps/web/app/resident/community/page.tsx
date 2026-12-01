'use client';

import React from 'react';
import Link from 'next/link';
import {
  Users,
  Sparkles,
  ShieldCheck,
  Coffee,
  HeartHandshake,
  MessageSquare,
  Lock,
  ArrowRight,
} from 'lucide-react';

export default function ResidentCommunityPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#1F4B99] to-[#163875] rounded-3xl p-6 sm:p-8 text-white shadow-card">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-medium mb-3 text-white/90">
            <Users className="w-3.5 h-3.5" />
            <span>Co-Living Community</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            ApnaSpace Resident Community
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-blue-100/90 leading-relaxed">
            Connect with fellow co-living residents, respect communal quiet hours, and participate
            in PG events.
          </p>
        </div>
      </div>

      {/* Feature Status Notice (Honest Architecture) */}
      <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1F4B99] flex items-center justify-center flex-shrink-0 mt-0.5">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">
              Privacy-First Direct Messaging Architecture
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed max-w-xl">
              Per ApnaSpace data protection rules, private mobile numbers and peer-to-peer chats are
              restricted to protect resident privacy. Co-living property events and announcements are
              communicated via verified property notices.
            </p>
          </div>
        </div>

        <Link
          href="/resident/notices"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white text-xs font-semibold flex-shrink-0 transition-colors"
        >
          <span>View Property Notices</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Community Values & Co-Living Etiquette Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle space-y-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Coffee className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-[#0F172A]">Quiet Hours & Rest</h3>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Quiet hours are observed from 11:00 PM to 7:00 AM daily across all corridors and common
            terraces to support studying and sleep.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-[#0F172A]">Shared Spaces & Cleanliness</h3>
          <p className="text-xs text-[#64748B] leading-relaxed">
            Keep dining rooms, water dispensers, and recreational lounges clean after use. Dispose of
            food waste in segregated bins.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle space-y-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-[#0F172A]">Safety & Visitor Policy</h3>
          <p className="text-xs text-[#64748B] leading-relaxed">
            All non-resident visitors must sign in at the gate reception desk and exit before 9:00
            PM per building security guidelines.
          </p>
        </div>
      </div>
    </div>
  );
}
