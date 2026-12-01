'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  FileText,
  CheckCircle2,
  AlertCircle,
  Clock,
  RefreshCw,
  Send,
  Lock,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Info,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type KycAttempt = {
  id: string;
  provider: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'VERIFIED' | 'FAILED' | 'EXPIRED';
  verifiedAt: string | null;
  failureReason: string | null;
  consentGivenAt: string | null;
  createdAt: string;
  providerReferenceId: string | null;
};

type KycMeData = {
  required: boolean;
  lifecycleStatus: string;
  latest: KycAttempt | null;
  attempts: KycAttempt[];
  notStarted: boolean;
};

export default function ResidentKycPage() {
  const [kycData, setKycData] = useState<KycMeData | null>(null);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [starting, setStarting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const token = () =>
    typeof window !== 'undefined'
      ? localStorage.getItem('apnaspace_access_token') ?? undefined
      : undefined;

  const loadKyc = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<KycMeData>('/kyc/me', { token: token() });
      if (res.success && res.data) {
        setKycData(res.data);
        setError(null);
      } else {
        setError(res.error?.message || 'Failed to fetch KYC verification status');
      }
    } catch {
      setError('Unable to contact KYC service');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadKyc();
  }, [loadKyc]);

  const handleStartKyc = async () => {
    if (!consentAccepted) {
      setError('Please accept the consent terms to proceed with ID verification.');
      return;
    }

    setStarting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await apiFetch('/kyc/me/start', {
        method: 'POST',
        token: token(),
        body: JSON.stringify({
          consentVersion: 'kyc-consent-v1',
          accepted: true,
        }),
      });

      if (res.success) {
        setSuccessMessage('KYC verification initiated. Check the status below.');
        await loadKyc();
      } else {
        setError(res.error?.message || 'Failed to start KYC verification');
      }
    } catch {
      setError('Network error starting verification');
    } finally {
      setStarting(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await apiFetch('/kyc/me/refresh', {
        method: 'POST',
        token: token(),
      });
      if (res.success) {
        await loadKyc();
      }
    } catch {
      // Ignore
    } finally {
      setRefreshing(false);
    }
  };

  const handleSimulate = async (outcome: 'VERIFIED' | 'FAILED') => {
    setSimulating(true);
    setError(null);
    try {
      const res = await apiFetch('/kyc/me/simulate', {
        method: 'POST',
        token: token(),
        body: JSON.stringify({ outcome }),
      });
      if (res.success) {
        setSuccessMessage(
          outcome === 'VERIFIED'
            ? 'KYC simulated as VERIFIED successfully!'
            : 'KYC simulated as FAILED for testing retry flow.',
        );
        await loadKyc();
      } else {
        setError(res.error?.message || 'Simulation error');
      }
    } catch {
      setError('Simulation network error');
    } finally {
      setSimulating(false);
    }
  };

  const latestStatus = kycData?.latest?.status || (kycData?.notStarted ? 'NOT_STARTED' : 'PENDING');
  const isVerified = latestStatus === 'VERIFIED';
  const isFailed = latestStatus === 'FAILED' || latestStatus === 'EXPIRED';
  const isInProgress = latestStatus === 'IN_PROGRESS' || latestStatus === 'PENDING';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            KYC & Document Verification
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Government ID validation for secure resident boarding and local police compliance
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#0F172A] self-start sm:self-auto transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh Status</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Main Status Hero Card */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-subtle">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-[#E2E8F0]">
          <div className="flex items-start gap-4">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                isVerified
                  ? 'bg-emerald-50 text-emerald-600'
                  : isFailed
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-amber-50 text-amber-600'
              }`}
            >
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Verification Status
                </span>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    isVerified
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : isFailed
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {latestStatus}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] mt-1">
                {isVerified
                  ? 'Your KYC is Fully Verified'
                  : isFailed
                  ? 'Verification Incomplete or Rejected'
                  : latestStatus === 'NOT_STARTED'
                  ? 'Identity Verification Pending'
                  : 'Verification In Progress'}
              </h2>
              <p className="text-xs text-[#64748B] mt-1 max-w-lg leading-relaxed">
                {isVerified
                  ? 'Your identity has been authenticated. You have completed the mandatory requirements for checking into your allocated PG room.'
                  : isFailed
                  ? 'The document was either blurred, expired, or failed matching. Please review and resubmit below.'
                  : 'All residents are required to complete digital identity verification per local municipal regulations.'}
              </p>
            </div>
          </div>
        </div>

        {/* Verification Checklist */}
        <div className="mt-6">
          <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-3">
            Verification Checklist
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-3">
              <CheckCircle2
                className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                  isVerified ? 'text-emerald-600' : 'text-slate-300'
                }`}
              />
              <div>
                <p className="text-xs font-bold text-[#0F172A]">Government ID</p>
                <p className="text-[11px] text-[#64748B]">Aadhaar / Passport / Voter ID</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-3">
              <CheckCircle2
                className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                  isVerified ? 'text-emerald-600' : 'text-slate-300'
                }`}
              />
              <div>
                <p className="text-xs font-bold text-[#0F172A]">Consent Agreement</p>
                <p className="text-[11px] text-[#64748B]">UIDAI & Police declaration</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-3">
              <CheckCircle2
                className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                  isVerified ? 'text-emerald-600' : 'text-slate-300'
                }`}
              />
              <div>
                <p className="text-xs font-bold text-[#0F172A]">Cross-Stay Identity</p>
                <p className="text-[11px] text-[#64748B]">Valid across ApnaSpace PGs</p>
              </div>
            </div>
          </div>
        </div>

        {/* Start / Consent Action */}
        {!isVerified && (
          <div className="mt-6 pt-6 border-t border-[#E2E8F0] space-y-4">
            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 flex items-start gap-3">
              <input
                id="kyc-consent"
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="w-4 h-4 rounded text-[#1F4B99] mt-0.5 focus:ring-[#1F4B99]"
              />
              <label htmlFor="kyc-consent" className="text-xs text-[#0F172A] leading-relaxed cursor-pointer">
                I hereby declare that the identity documents submitted belong to me and I consent to
                ApnaSpace and the property owner verifying my identity via authorized government
                electronic verification channels for tenant onboarding compliance.
              </label>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleStartKyc}
                disabled={starting || !consentAccepted}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {starting
                    ? 'Initiating...'
                    : latestStatus === 'NOT_STARTED'
                    ? 'Initiate KYC Verification'
                    : 'Retry Verification'}
                </span>
              </button>
            </div>

            {/* Development Simulation Toolbar */}
            <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2 mb-2">
                <Info className="w-4 h-4 text-[#64748B]" />
                <span className="text-xs font-bold text-[#0F172A]">Development & Sandbox Mode</span>
              </div>
              <p className="text-[11px] text-[#64748B] mb-3 leading-relaxed">
                Production DigiLocker / HyperVerge API credentials are not set on this sandbox
                environment. Use the buttons below to test the verification pipeline:
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => handleSimulate('VERIFIED')}
                  disabled={simulating}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  Simulate Verified
                </button>
                <button
                  onClick={() => handleSimulate('FAILED')}
                  disabled={simulating}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  Simulate Failed
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Verification History Log */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 shadow-subtle">
        <h3 className="text-sm font-bold text-[#0F172A] mb-4">Verification Audit History</h3>
        {!kycData?.attempts || kycData.attempts.length === 0 ? (
          <p className="text-xs text-[#64748B]">No previous verification attempts recorded.</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-2xl overflow-hidden">
            {kycData.attempts.map((attempt) => (
              <div
                key={attempt.id}
                className="p-4 flex items-center justify-between text-xs hover:bg-slate-50 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#0F172A]">
                      Provider: {attempt.provider}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        attempt.status === 'VERIFIED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : attempt.status === 'FAILED'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {attempt.status}
                    </span>
                  </div>
                  {attempt.failureReason && (
                    <p className="text-rose-600 text-[11px] mt-0.5">
                      Reason: {attempt.failureReason}
                    </p>
                  )}
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    Attempt ID: #{attempt.id.slice(0, 8)} •{' '}
                    {new Date(attempt.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>

                {attempt.verifiedAt && (
                  <span className="text-[11px] font-semibold text-emerald-700">
                    Verified on {new Date(attempt.verifiedAt).toLocaleDateString('en-IN')}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
