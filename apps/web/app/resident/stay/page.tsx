'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { isDemoLoginEnabled } from '@/lib/demo';
import {
  Bed,
  Building2,
  Calendar,
  CreditCard,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Download,
  Wifi,
  Sparkles,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type StayDetails = {
  id: string;
  status: string;
  checkInDate: string | null;
  expectedCheckOutDate?: string | null;
  expectedCheckout?: string | null;
  monthlyRentPaise?: number;
  rentPaise?: number;
  securityDepositPaise?: number;
  depositPaise?: number;
  property?: {
    id: string;
    name: string;
    address: string;
    city: string;
    state?: string;
    pincode?: string;
    contactMobile?: string | null;
    contactEmail?: string | null;
  };
  bed?: {
    id: string;
    label: string;
    status: string;
    room?: {
      id: string;
      number: string;
      sharingType?: string;
      floor?: {
        number: number;
        building?: {
          name: string;
        };
      };
    };
  };
  deposits?: Array<{
    id: string;
    amountPaise: number;
    status: string;
    receivedAt?: string | null;
  }>;
};

export default function MyStayPage() {
  const [stay, setStay] = useState<StayDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [demoSigningIn, setDemoSigningIn] = useState(false);

  const fetchStay = async () => {
    setLoading(true);
    setError(null);
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('apnaspace_access_token') || undefined
        : undefined;

    if (!token) {
      setStay(null);
      setLoading(false);
      return;
    }

    const res = await apiFetch<StayDetails>('/residents/me/stay', {
      token,
      redirectOn401: false,
    });
    if (res.success && res.data) {
      setStay(res.data);
    } else {
      setError(res.error?.message || 'Stay record not found for your account');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchStay();

    const handleAuthChange = () => {
      fetchStay();
    };

    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('apnaspace_auth_change', handleAuthChange);

    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('apnaspace_auth_change', handleAuthChange);
    };
  }, []);

  const handleDemoSignIn = async () => {
    setDemoSigningIn(true);
    setError(null);
    try {
      // 1. Issue OTP for demo resident mobile
      await apiFetch('/auth/resident/send-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: '+910000000012' }),
        redirectOn401: false,
      });

      // 2. Verify with dev bypass code 123456
      const res = await apiFetch<{
        accessToken: string;
        user: any;
        role: string;
        roles: string[];
      }>('/auth/resident/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: '+910000000012', code: '123456' }),
        redirectOn401: false,
      });

      if (res.success && res.data?.accessToken) {
        const residentUser = {
          ...res.data.user,
          role: 'RESIDENT',
        };
        localStorage.setItem('apnaspace_access_token', res.data.accessToken);
        localStorage.setItem('apnaspace_user', JSON.stringify(residentUser));
        localStorage.setItem('apnaspace_roles', JSON.stringify(['RESIDENT']));
        try {
          document.cookie = `apnaspace_access_token=${res.data.accessToken}; path=/; max-age=604800; SameSite=Lax`;
        } catch {}
        window.dispatchEvent(new Event('apnaspace_auth_change'));
        await fetchStay();
      } else {
        setError(res.error?.message || 'Demo login failed');
      }
    } catch (e: any) {
      setError(e.message || 'Demo login failed');
    } finally {
      setDemoSigningIn(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-44 bg-white rounded-2xl border border-[#E2E8F0]" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-64 bg-white rounded-2xl border border-[#E2E8F0]" />
          <div className="h-64 bg-white rounded-2xl border border-[#E2E8F0]" />
        </div>
      </div>
    );
  }

  if (error || !stay) {
    return (
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-8 text-center max-w-lg mx-auto my-12 shadow-card">
        <div className="w-12 h-12 bg-blue-50 text-[#0064F6] rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Bed className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-[#0F172A] mb-1">
          {error ? 'Unable to Load Stay' : 'Resident Sign-In Required'}
        </h2>
        <p className="text-sm text-[#64748B] mb-6">
          {error || 'Sign in with your mobile number to view your allocated room, bed, and rent terms.'}
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-3">
          {isDemoLoginEnabled() && (
            <button
              onClick={handleDemoSignIn}
              disabled={demoSigningIn}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0064F6] text-white text-xs font-semibold hover:bg-[#0050CC] transition-colors"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>{demoSigningIn ? 'Accessing Demo...' : '1-Click Demo Resident'}</span>
            </button>
          )}
          <Link
            href="/login?role=resident"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-[#0F172A] text-xs font-semibold hover:bg-slate-50 transition-colors"
          >
            Sign In with OTP
          </Link>
        </div>
      </div>
    );
  }

  const property = stay.property;
  const bed = stay.bed;
  const room = bed?.room;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                stay.status === 'ACTIVE' || stay.status === 'CHECKED_IN'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-blue-50 text-[#0064F6] border border-blue-200'
              }`}
            >
              {stay.status}
            </span>
            <span className="text-xs text-[#64748B]">Stay ID: #{stay.id.slice(0, 8)}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            {property?.name || 'Authorized Residence'}
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] flex items-center gap-1.5 mt-1">
            <MapPin className="w-3.5 h-3.5 text-[#0064F6]" />
            <span>
              {property?.address
                ? `${property.address}, ${property.city || ''} ${property.pincode || ''}`
                : 'Bangalore, India'}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/resident/invoices"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0064F6] hover:bg-[#0050CC] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
          >
            <CreditCard className="w-4 h-4" />
            <span>Billing & Rent</span>
          </Link>
          <Link
            href="/resident/checkout"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-[#0F172A] text-xs sm:text-sm font-semibold transition-colors"
          >
            <span>Move-Out Notice</span>
          </Link>
        </div>
      </div>

      {/* Two Column Layout: Allocation & Financial Terms */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Room & Bed Allocation */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#0064F6] flex items-center justify-center">
              <Bed className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Room & Bed Allocation</h2>
              <p className="text-xs text-[#64748B]">Current assigned accommodation</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                Room Number
              </p>
              <p className="text-lg font-bold text-[#0F172A] mt-1">
                {room?.number ? `Room ${room.number}` : 'Unassigned'}
              </p>
              <p className="text-xs text-[#64748B] mt-0.5">
                {room?.floor?.number !== undefined ? `Floor ${room.floor.number}` : 'Ground Floor'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                Bed Tag
              </p>
              <p className="text-lg font-bold text-[#0F172A] mt-1">
                {bed?.label ? `Bed ${bed.label}` : 'Pending Bed'}
              </p>
              <p className="text-xs text-[#64748B] mt-0.5">
                {room?.sharingType || 'Standard Sharing'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                Check-in Date
              </p>
              <p className="text-sm font-bold text-[#0F172A] mt-1">
                {stay.checkInDate
                  ? new Date(stay.checkInDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : 'Pending'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                Expected Move-Out
              </p>
              <p className="text-sm font-bold text-[#0F172A] mt-1">
                {(stay.expectedCheckOutDate || stay.expectedCheckout)
                  ? new Date(stay.expectedCheckOutDate || stay.expectedCheckout!).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                  : 'Open-ended'}
              </p>
            </div>
          </div>

          <div className="pt-2 text-xs text-[#64748B] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>Allocation verified and linked to your tenant identity record.</span>
          </div>
        </div>

        {/* Financial & Rent Terms */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Billing & Deposit Terms</h2>
              <p className="text-xs text-[#64748B]">Agreed rent and deposit schedule</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#0F172A]">Monthly Base Rent</p>
                <p className="text-[11px] text-[#64748B]">Due by the 5th of every month</p>
              </div>
              <p className="text-lg font-bold text-[#0F172A]">
                ₹{(((stay.monthlyRentPaise ?? stay.rentPaise) || 0) / 100).toLocaleString('en-IN')}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#0F172A]">Security Deposit</p>
                <p className="text-[11px] text-[#64748B]">Refundable at checkout inspection</p>
              </div>
              <p className="text-lg font-bold text-[#0F172A]">
                ₹{(((stay.securityDepositPaise ?? stay.depositPaise) || 0) / 100).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="pt-2">
            <Link
              href="/resident/invoices"
              className="w-full flex items-center justify-between p-3 rounded-xl border border-[#E2E8F0] hover:bg-[#EFF6FF]/50 hover:border-[#0064F6] transition-all text-xs font-semibold text-[#0064F6]"
            >
              <span>View Invoices & Transaction Receipts</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Property Contacts & House Amenities */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Contact Info */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle">
          <h2 className="text-base font-bold text-[#0F172A] mb-4">Property Management Contacts</h2>
          <div className="space-y-3">
            {property?.contactMobile && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0064F6] flex items-center justify-center">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-semibold text-[#0F172A]">Manager Phone</p>
                  <p className="text-[#64748B]">{property.contactMobile}</p>
                </div>
              </div>
            )}
            {property?.contactEmail && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0064F6] flex items-center justify-center">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-semibold text-[#0F172A]">Management Email</p>
                  <p className="text-[#64748B]">{property.contactEmail}</p>
                </div>
              </div>
            )}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0064F6] flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <p className="font-semibold text-[#0F172A]">Gate & Curfew Hours</p>
                <p className="text-[#64748B]">Entry closes at 11:00 PM • Late entry requires notice</p>
              </div>
            </div>
          </div>
        </div>

        {/* House Rules & Amenities */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-subtle">
          <h2 className="text-base font-bold text-[#0F172A] mb-4">PG Rules & Amenities</h2>
          <ul className="space-y-2.5 text-xs text-[#0F172A]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>High-speed Wi-Fi throughout all rooms and common lounges</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>Daily room housekeeping and clean linen service weekly</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>Biometric / Smart card access with 24/7 CCTV security</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>30-day notice period required before checkout settlement</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>No smoking or alcohol inside premises</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
