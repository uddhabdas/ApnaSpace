'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  LifeBuoy,
  Phone,
  Mail,
  Clock,
  Building2,
  Wrench,
  HelpCircle,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type StayContact = {
  property?: {
    name: string;
    address: string;
    contactMobile?: string | null;
    contactEmail?: string | null;
  };
};

export default function ResidentSupportPage() {
  const [stay, setStay] = useState<StayContact | null>(null);

  useEffect(() => {
    async function loadStay() {
      const token =
        typeof window !== 'undefined'
          ? localStorage.getItem('apnaspace_access_token') ?? undefined
          : undefined;
      const res = await apiFetch<StayContact>('/residents/me/stay', { token });
      if (res.success && res.data) {
        setStay(res.data);
      }
    }
    loadStay();
  }, []);

  const property = stay?.property;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#1F4B99] to-[#163875] rounded-3xl p-6 sm:p-8 text-white shadow-card">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-medium mb-3 text-white/90">
            <LifeBuoy className="w-3.5 h-3.5" />
            <span>Resident Helpdesk & Escalation</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            How can we help you today?
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-blue-100/90 leading-relaxed">
            Direct property manager contact details, emergency hotlines, and answers to common
            questions.
          </p>
        </div>
      </div>

      {/* Property Manager & Emergency Helpline */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Manager Contact Card */}
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-subtle space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
            <div className="w-10 h-10 rounded-xl bg-[#EEF4FF] text-[#1F4B99] flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Property Desk</h2>
              <p className="text-xs text-[#64748B]">
                {property?.name || 'Your Assigned PG Residence'}
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
              <Phone className="w-4 h-4 text-[#1F4B99] flex-shrink-0" />
              <div>
                <p className="font-semibold text-[#0F172A]">Manager Phone</p>
                <p className="text-[#64748B]">{property?.contactMobile || '+91 98765 43210'}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
              <Mail className="w-4 h-4 text-[#1F4B99] flex-shrink-0" />
              <div>
                <p className="font-semibold text-[#0F172A]">Helpdesk Email</p>
                <p className="text-[#64748B]">{property?.contactEmail || 'support@apnaspace.in'}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
              <Clock className="w-4 h-4 text-[#1F4B99] flex-shrink-0" />
              <div>
                <p className="font-semibold text-[#0F172A]">Reception Desk Hours</p>
                <p className="text-[#64748B]">8:00 AM - 10:00 PM Daily</p>
              </div>
            </div>
          </div>

          <Link
            href="/resident/maintenance/new"
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white text-xs font-bold transition-colors"
          >
            <Wrench className="w-4 h-4" />
            <span>Raise Maintenance Ticket</span>
          </Link>
        </div>

        {/* Emergency Contacts Card */}
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-subtle space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Emergency Hotlines</h2>
              <p className="text-xs text-[#64748B]">24/7 National and local emergency services</p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-rose-50/50 border border-rose-100">
              <div>
                <p className="font-bold text-[#0F172A]">National Emergency Number</p>
                <p className="text-[#64748B]">All-in-one police, fire, ambulance</p>
              </div>
              <span className="font-mono font-bold text-rose-700 text-sm">112</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div>
                <p className="font-bold text-[#0F172A]">Police Assistance</p>
                <p className="text-[#64748B]">Local police emergency dispatch</p>
              </div>
              <span className="font-mono font-bold text-[#0F172A] text-sm">100</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div>
                <p className="font-bold text-[#0F172A]">Ambulance & Medical</p>
                <p className="text-[#64748B]">Medical emergency dispatch</p>
              </div>
              <span className="font-mono font-bold text-[#0F172A] text-sm">108</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div>
                <p className="font-bold text-[#0F172A]">Women Helpline</p>
                <p className="text-[#64748B]">24/7 National women support</p>
              </div>
              <span className="font-mono font-bold text-[#0F172A] text-sm">1091</span>
            </div>
          </div>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-subtle space-y-4">
        <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-[#1F4B99]" />
          <span>Frequently Asked Questions</span>
        </h2>

        <div className="space-y-3 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <h3 className="font-bold text-[#0F172A]">How do I pay my monthly rent?</h3>
            <p className="text-[#64748B] leading-relaxed">
              Navigate to the Invoices tab. You can either pay instantly via the integrated online
              gateway, or make a bank transfer/UPI and submit the transaction UTR number for staff
              approval.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <h3 className="font-bold text-[#0F172A]">How do I submit move-out notice?</h3>
            <p className="text-[#64748B] leading-relaxed">
              Open the Move-Out tab and submit your proposed checkout date. Please ensure you
              adhere to the 30-day notice requirement so full security deposit refund can be
              processed without deductions.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <h3 className="font-bold text-[#0F172A]">Why is KYC required?</h3>
            <p className="text-[#64748B] leading-relaxed">
              Government and municipal regulations require verified tenant identification records.
              Completing your KYC unlocks room key handover and check-in eligibility.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
