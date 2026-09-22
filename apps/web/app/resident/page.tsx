'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type MeResident = {
  id: string;
  mobile: string;
  lifecycleStatus: string;
  expectedCheckIn: string | null;
  profile: {
    fullName: string | null;
    email: string | null;
    gender: string;
    dateOfBirth: string | null;
    photoKey: string | null;
  } | null;
  emergencyContacts: Array<{ id: string; name: string; phone: string; relationship: string }>;
  stays: Array<{
    property: { name: string } | null;
    bed: { label: string; room: { number: string } | null } | null;
  }>;
  onboarding: {
    profileComplete: boolean;
    emergencyContactComplete: boolean;
    bedAllocated: boolean;
    waitingForBed: boolean;
    kyc: string;
    kycPending?: boolean;
    kycVerified?: boolean;
  };
};

type StayDetail = {
  id: string;
  status: string;
  checkInDate?: string | null;
  actualCheckout?: string | null;
  expectedCheckout?: string | null;
  rentPaise: number;
  depositPaise: number;
  property?: { name: string } | null;
  bed?: {
    id: string;
    label: string;
    room?: {
      number: string;
      floor?: { name: string; building?: { name: string } } | null;
    } | null;
  } | null;
  deposits?: Array<{ amountPaise: number; heldPaise: number; refundedPaise: number }>;
  finalSettlement?: SettlementData | null;
};

type CheckoutRequestDetail = {
  id: string;
  status: 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
  requestedDate: string;
  expectedCheckoutDate: string;
  reason?: string | null;
  comment?: string | null;
  rejectReason?: string | null;
  approvedAt?: string | null;
  rejectedAt?: string | null;
  completedAt?: string | null;
};

type SettlementData = {
  totalRentDuePaise: number;
  totalOtherChargesPaise: number;
  totalInvoicePaise: number;
  totalPaymentsPaise: number;
  depositAmountPaise: number;
  depositHeldPaise: number;
  depositRefundablePaise: number;
  depositRefundedPaise: number;
  outstandingAmountPaise: number;
  refundDueAmountPaise: number;
  netPayableByResidentPaise: number;
  netRefundableToResidentPaise: number;
};

type SettlementResponse = {
  settlement: SettlementData | null;
  preview: SettlementData | null;
  settled: boolean;
};

export default function ResidentHome() {
  const [token, setToken] = useState<string | undefined>();
  const [mobile, setMobile] = useState('+910000000013');
  const [code, setCode] = useState('123456');
  const [me, setMe] = useState<MeResident | null>(null);
  const [stay, setStay] = useState<StayDetail | null>(null);
  const [checkoutRequest, setCheckoutRequest] = useState<CheckoutRequestDetail | null>(null);
  const [settlement, setSettlement] = useState<SettlementData | null>(null);
  const [isSettled, setIsSettled] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<
    Array<{ id: string; channel: string; type: string; subject: string | null; body: string; createdAt: string }>
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Profile editing
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('UNSPECIFIED');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [ecName, setEcName] = useState('');
  const [ecPhone, setEcPhone] = useState('');
  const [ecRel, setEcRel] = useState('Parent');

  // Checkout request form
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [expectedCheckoutDate, setExpectedCheckoutDate] = useState('');
  const [checkoutReason, setCheckoutReason] = useState('Relocation');
  const [checkoutNotes, setCheckoutNotes] = useState('');
  const [submittingCheckout, setSubmittingCheckout] = useState(false);

  useEffect(() => {
    const t = localStorage.getItem('apnaspace_access_token') ?? undefined;
    setToken(t);
    if (t) void loadAll(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadAll = useCallback(async (access?: string) => {
    const t = access ?? token;
    const res = await apiFetch<MeResident>('/residents/me', { token: t });
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to load profile');
      return;
    }
    setMe(res.data);
    setFullName(res.data.profile?.fullName ?? '');
    setEmail(res.data.profile?.email ?? '');
    setGender(res.data.profile?.gender ?? 'UNSPECIFIED');
    setDateOfBirth(res.data.profile?.dateOfBirth?.slice(0, 10) ?? '');
    setError(null);

    // Load stay details
    const stayRes = await apiFetch<StayDetail>('/residents/me/stay', { token: t });
    if (stayRes.success) {
      setStay(stayRes.data);
    } else {
      setStay(null);
    }

    // Load checkout request if any
    const coRes = await apiFetch<CheckoutRequestDetail>('/residents/me/checkout-request', { token: t });
    if (coRes.success) {
      setCheckoutRequest(coRes.data);
    } else {
      setCheckoutRequest(null);
    }

    // Load settlement if applicable
    const stRes = await apiFetch<SettlementResponse>('/residents/me/stay/settlement', { token: t });
    if (stRes.success) {
      setSettlement(stRes.data.settlement ?? stRes.data.preview);
      setIsSettled(stRes.data.settled);
    }

    // Load recent notifications
    try {
      const notifRes = await apiFetch<any>('/resident/notifications?limit=5', { token: t });
      const notifPayload = (notifRes?.data ?? notifRes) as any;
      if (notifPayload && notifPayload.items) {
        setNotifications(notifPayload.items);
      }
    } catch {
      // Non-blocking
    }
  }, [token]);

  async function sendOtp() {
    setError(null);
    const res = await apiFetch('/auth/resident/send-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile }),
    });
    if (!res.success) setError(res.error?.message ?? 'OTP send failed');
  }

  async function verifyOtp() {
    setError(null);
    const res = await apiFetch<{ accessToken: string }>('/auth/resident/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile, code }),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'OTP verify failed');
      return;
    }
    localStorage.setItem('apnaspace_access_token', res.data.accessToken);
    setToken(res.data.accessToken);
    await loadAll(res.data.accessToken);
  }

  async function saveProfile() {
    const res = await apiFetch('/residents/me/profile', {
      method: 'PATCH',
      token,
      body: JSON.stringify({
        fullName,
        email: email || undefined,
        gender,
        ...(dateOfBirth ? { dateOfBirth } : {}),
      }),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Profile update failed');
      return;
    }
    await loadAll();
  }

  async function addEmergency() {
    const res = await apiFetch('/residents/me/emergency-contacts', {
      method: 'POST',
      token,
      body: JSON.stringify({ name: ecName, phone: ecPhone, relationship: ecRel }),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Emergency contact failed');
      return;
    }
    setEcName('');
    setEcPhone('');
    await loadAll();
  }

  async function startKyc() {
    const res = await apiFetch('/kyc/me/start', {
      method: 'POST',
      token,
      body: JSON.stringify({ accepted: true, consentVersion: 'kyc-consent-v1' }),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'KYC start failed');
      return;
    }
    await loadAll();
  }

  async function completeKycStub() {
    await apiFetch('/kyc/me/simulate', {
      method: 'POST',
      token,
      body: JSON.stringify({ outcome: 'VERIFIED' }),
    });
    await loadAll();
  }

  async function handleRequestCheckout() {
    if (!expectedCheckoutDate) {
      setError('Please select an expected checkout date');
      return;
    }
    setSubmittingCheckout(true);
    setError(null);
    setSuccess(null);
    const res = await apiFetch('/residents/me/checkout-request', {
      method: 'POST',
      token,
      body: JSON.stringify({
        expectedCheckoutDate: new Date(expectedCheckoutDate).toISOString(),
        reason: checkoutReason || undefined,
        notes: checkoutNotes.trim() || undefined,
      }),
    });
    setSubmittingCheckout(false);
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to submit checkout request');
      return;
    }
    setShowCheckoutModal(false);
    setExpectedCheckoutDate('');
    setCheckoutNotes('');
    setSuccess('Checkout request submitted successfully for manager approval.');
    await loadAll();
  }

  const formatRupees = (paise?: number) =>
    ((paise ?? 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 });

  const needsProfile = me && (!me.onboarding.profileComplete || !me.onboarding.emergencyContactComplete);
  const needsKyc =
    me &&
    !needsProfile &&
    (me.lifecycleStatus === 'PROFILE_PENDING' || me.lifecycleStatus === 'KYC_PENDING');

  const displayProperty = stay?.property?.name ?? me?.stays?.[0]?.property?.name ?? '—';
  const displayRoom = stay?.bed?.room?.number ?? me?.stays?.[0]?.bed?.room?.number ?? '—';
  const displayBed = stay?.bed?.label ?? me?.stays?.[0]?.bed?.label ?? '—';

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-4 py-8 pb-24 text-ink">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">ApnaSpace</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Resident Portal</h1>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 shadow-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 shadow-sm">
          {success}
        </div>
      )}

      {/* Unauthenticated Login Card */}
      {!me && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">OTP Login</h2>
          <p className="text-xs text-muted">Enter your invited mobile number to access your stay.</p>
          <input
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/20"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="+91..."
          />
          <button
            type="button"
            className="w-full rounded-xl bg-slate-100 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 transition-colors"
            onClick={() => void sendOtp()}
          >
            Send Verification Code
          </button>
          <input
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/20"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="6-digit OTP code"
          />
          <button
            type="button"
            className="w-full rounded-xl bg-brand py-2.5 text-sm font-semibold text-white hover:bg-brand-hover shadow-sm transition-colors"
            onClick={() => void verifyOtp()}
          >
            Verify &amp; Enter
          </button>
        </section>
      )}

      {/* Profile Form */}
      {me && needsProfile && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">Complete Profile</h2>
          <input
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            placeholder="Full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <input
            type="date"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
          />
          <select
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
          >
            <option value="UNSPECIFIED">Gender</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </select>
          <input
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button
            type="button"
            className="w-full rounded-xl bg-brand py-2 text-sm font-medium text-white"
            onClick={() => void saveProfile()}
          >
            Save Profile
          </button>

          <h3 className="pt-2 font-medium text-slate-800">Emergency Contact</h3>
          <input
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            placeholder="Contact Name"
            value={ecName}
            onChange={(e) => setEcName(e.target.value)}
          />
          <input
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            placeholder="Contact Phone"
            value={ecPhone}
            onChange={(e) => setEcPhone(e.target.value)}
          />
          <input
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            placeholder="Relationship (e.g. Parent)"
            value={ecRel}
            onChange={(e) => setEcRel(e.target.value)}
          />
          <button
            type="button"
            className="w-full rounded-xl border border-slate-200 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onClick={() => void addEmergency()}
          >
            Add Emergency Contact
          </button>
        </section>
      )}

      {/* KYC Form */}
      {me && needsKyc && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm text-sm">
          <h2 className="font-semibold text-slate-900">Identity Verification (KYC)</h2>
          <p className="text-xs text-muted">
            ApnaSpace uses secure identity verification. Full Aadhaar is never stored.
          </p>
          <label className="flex items-start gap-2 text-xs text-slate-700">
            <input type="checkbox" className="mt-0.5 rounded" defaultChecked />
            <span>I consent to identity verification for PG onboarding (policy kyc-consent-v1).</span>
          </label>
          {me.lifecycleStatus === 'PROFILE_PENDING' && (
            <button
              type="button"
              className="w-full rounded-xl bg-brand py-2 text-sm font-medium text-white"
              onClick={() => void startKyc()}
            >
              Start KYC
            </button>
          )}
          {me.lifecycleStatus === 'KYC_PENDING' && (
            <button
              type="button"
              className="w-full rounded-xl bg-brand py-2 text-sm font-medium text-white"
              onClick={() => void completeKycStub()}
            >
              Complete Verification (Dev Stub)
            </button>
          )}
        </section>
      )}

      {/* ========================================================= */}
      {/* PHASE 9 STAY LIFECYCLE STATES                             */}
      {/* ========================================================= */}

      {me && !needsProfile && !needsKyc && (
        <>
          {/* STATE 1: READY FOR CHECK-IN */}
          {me.lifecycleStatus === 'READY_FOR_CHECKIN' && (
            <section className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="flex h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
                <h2 className="font-bold text-emerald-900">Ready for Check-in</h2>
              </div>
              <p className="text-xs text-emerald-950/80 leading-relaxed">
                Your onboarding, KYC verification, and advance payment are verified. You are all set to check
                in upon your arrival at the PG.
              </p>
              <div className="rounded-xl border border-emerald-200 bg-white p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Property:</span>
                  <span className="font-semibold text-slate-900">{displayProperty}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Room / Bed:</span>
                  <span className="font-semibold text-slate-900">
                    Room {displayRoom} · Bed {displayBed}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Expected Arrival:</span>
                  <span className="font-medium text-slate-800">
                    {me.expectedCheckIn ? new Date(me.expectedCheckIn).toLocaleDateString() : 'Today'}
                  </span>
                </div>
              </div>
              <div className="text-xs text-emerald-900">
                Please present yourself to the PG manager upon arrival. They will record your check-in and
                hand over room keys.
              </div>
            </section>
          )}

          {/* STATE 2: ACTIVE STAY */}
          {(me.lifecycleStatus === 'CHECKED_IN' || me.lifecycleStatus === 'ACTIVE') && (
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <h2 className="font-bold text-slate-900">Active Stay</h2>
                  </div>
                  <p className="text-xs text-muted mt-0.5">Currently checked in</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  ACTIVE
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 space-y-2.5 text-sm border border-slate-100">
                <div className="flex justify-between">
                  <span className="text-muted">Property:</span>
                  <span className="font-semibold text-slate-900">{displayProperty}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Room &amp; Bed:</span>
                  <span className="font-semibold text-slate-900">
                    Room {displayRoom} · Bed {displayBed}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Check-in Date:</span>
                  <span className="font-medium text-slate-800">
                    {stay?.checkInDate ? new Date(stay.checkInDate).toLocaleDateString() : '—'}
                  </span>
                </div>
                {stay?.rentPaise ? (
                  <div className="flex justify-between">
                    <span className="text-muted">Monthly Rent:</span>
                    <span className="font-medium text-slate-800">₹{formatRupees(stay.rentPaise)}</span>
                  </div>
                ) : null}
                {stay?.depositPaise ? (
                  <div className="flex justify-between">
                    <span className="text-muted">Security Deposit:</span>
                    <span className="font-medium text-slate-800">₹{formatRupees(stay.depositPaise)}</span>
                  </div>
                ) : null}
              </div>

              {/* Request Checkout Action */}
              <div className="pt-2">
                <button
                  type="button"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors shadow-sm"
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() + 15);
                    setExpectedCheckoutDate(d.toISOString().slice(0, 10));
                    setShowCheckoutModal(true);
                  }}
                >
                  Request Checkout / Notice
                </button>
              </div>
            </section>
          )}

          {/* STATE 3: CHECKOUT REQUESTED */}
          {me.lifecycleStatus === 'CHECKOUT_REQUESTED' && (
            <section className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500 animate-pulse" />
                  <h2 className="font-bold text-amber-950">Checkout Requested</h2>
                </div>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  {checkoutRequest?.status ?? 'PENDING REVIEW'}
                </span>
              </div>

              <div className="rounded-xl border border-amber-200/80 bg-white p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Expected Departure:</span>
                  <span className="font-semibold text-slate-900">
                    {checkoutRequest?.expectedCheckoutDate
                      ? new Date(checkoutRequest.expectedCheckoutDate).toLocaleDateString()
                      : '—'}
                  </span>
                </div>
                {checkoutRequest?.reason && (
                  <div className="flex justify-between">
                    <span className="text-muted">Reason:</span>
                    <span className="font-medium text-slate-800">{checkoutRequest.reason}</span>
                  </div>
                )}
                {checkoutRequest?.status === 'APPROVED' && (
                  <div className="rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-900 border border-emerald-200">
                    <strong>Approved by Manager:</strong> Your checkout request has been approved. Please hand
                    over room keys on your departure date.
                  </div>
                )}
                {checkoutRequest?.status === 'REJECTED' && checkoutRequest?.rejectReason && (
                  <div className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-900 border border-rose-200">
                    <strong>Rejection reason:</strong> {checkoutRequest.rejectReason}
                  </div>
                )}
              </div>

              {/* Settlement Preview if available */}
              {settlement && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-xs">
                  <h3 className="font-semibold text-slate-900 text-sm">Estimated Settlement</h3>
                  <div className="flex justify-between">
                    <span className="text-muted">Total Invoiced:</span>
                    <span className="font-medium">₹{formatRupees(settlement.totalInvoicePaise)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Total Paid:</span>
                    <span className="font-medium text-emerald-700">
                      ₹{formatRupees(settlement.totalPaymentsPaise)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Deposit Refundable:</span>
                    <span className="font-medium">₹{formatRupees(settlement.depositRefundablePaise)}</span>
                  </div>
                  <div className="border-t border-slate-100 pt-1 flex justify-between font-semibold">
                    <span>Est. Net Refund:</span>
                    <span className="text-emerald-700">
                      ₹{formatRupees(settlement.netRefundableToResidentPaise)}
                    </span>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* STATE 4: CHECKED OUT */}
          {me.lifecycleStatus === 'CHECKED_OUT' && (
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-slate-900">Stay Completed</h2>
                  <p className="text-xs text-muted">Checked out on {stay?.actualCheckout ? new Date(stay.actualCheckout).toLocaleDateString() : '—'}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  CHECKED OUT
                </span>
              </div>

              {/* Final Settlement Breakdown */}
              {settlement ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-slate-900 text-sm">Final Settlement</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold text-[10px] ${
                        isSettled || settlement.outstandingAmountPaise === 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isSettled || settlement.outstandingAmountPaise === 0 ? 'FINANCIALLY SETTLED' : 'OUTSTANDING BALANCE'}
                    </span>
                  </div>

                  <div className="flex justify-between pt-1">
                    <span className="text-muted">Total Rent Due:</span>
                    <span className="font-medium">₹{formatRupees(settlement.totalRentDuePaise)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Total Invoiced:</span>
                    <span className="font-medium">₹{formatRupees(settlement.totalInvoicePaise)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Total Payments Made:</span>
                    <span className="font-medium text-emerald-700">
                      ₹{formatRupees(settlement.totalPaymentsPaise)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Deposit Paid:</span>
                    <span className="font-medium">₹{formatRupees(settlement.depositAmountPaise)}</span>
                  </div>
                  {settlement.depositHeldPaise > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted">Deposit Deductions/Held:</span>
                      <span className="font-medium text-amber-800">
                        ₹{formatRupees(settlement.depositHeldPaise)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted">Deposit Refundable:</span>
                    <span className="font-medium text-slate-900">
                      ₹{formatRupees(settlement.depositRefundablePaise)}
                    </span>
                  </div>

                  <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-sm">
                    {settlement.outstandingAmountPaise > 0 ? (
                      <>
                        <span className="text-rose-700">Amount Payable:</span>
                        <span className="text-rose-700">
                          ₹{formatRupees(settlement.netPayableByResidentPaise)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-emerald-800">Net Refund Due:</span>
                        <span className="text-emerald-800">
                          ₹{formatRupees(settlement.netRefundableToResidentPaise)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              ) : null}
            </section>
          )}

          {/* Standard Onboarding Status for earlier states */}
          {['INVITED', 'OTP_VERIFIED', 'BED_ALLOCATED', 'PAYMENT_PENDING', 'AGREEMENT_PENDING'].includes(
            me.lifecycleStatus,
          ) && (
            <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm text-sm">
              <h2 className="font-semibold text-slate-900">Onboarding Status</h2>
              <div className="space-y-1.5 text-xs text-slate-700">
                <p>Profile: {me.onboarding.profileComplete ? '✓ Completed' : 'Pending'}</p>
                <p>KYC: {me.onboarding.kycVerified ? '✓ Verified' : me.onboarding.kyc}</p>
                <p>Bed: {me.onboarding.bedAllocated ? '✓ Allocated' : 'Pending allocation'}</p>
              </div>
              <hr className="border-slate-100" />
              <p className="text-xs">
                <span className="text-muted">Current status:</span>{' '}
                <span className="font-semibold text-slate-800">{me.lifecycleStatus}</span>
              </p>
              {me.lifecycleStatus === 'PAYMENT_PENDING' && (
                <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900 border border-amber-200">
                  Advance invoice is pending payment. Please visit{' '}
                  <a href="/resident/invoices" className="font-semibold text-brand underline">
                    Payments
                  </a>{' '}
                  to pay and become ready for check-in.
                </div>
              )}
            </section>
          )}

          {/* Notifications & Messages Feed */}
          {notifications.length > 0 && (
            <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Recent Notices & Updates
                </h3>
                <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                  💬 WhatsApp
                </span>
              </div>
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div key={n.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800">{n.subject || n.type}</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(n.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-slate-600 line-clamp-3">{n.body}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Checkout Request Modal */}
      {showCheckoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Request Checkout</h2>
            <p className="mt-1 text-xs text-muted">
              Submit your expected checkout date and reason for manager review.
            </p>

            <label className="mt-4 block text-xs font-semibold text-slate-700">
              Expected Checkout Date
              <input
                type="date"
                className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm"
                value={expectedCheckoutDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setExpectedCheckoutDate(e.target.value)}
              />
            </label>

            <label className="mt-3 block text-xs font-semibold text-slate-700">
              Reason for Leaving
              <select
                className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm bg-white"
                value={checkoutReason}
                onChange={(e) => setCheckoutReason(e.target.value)}
              >
                <option value="Relocation">Job / College Relocation</option>
                <option value="Completed course">Completed Course / Internship</option>
                <option value="Found other accommodation">Found Other Accommodation</option>
                <option value="Personal reasons">Personal Reasons</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label className="mt-3 block text-xs font-semibold text-slate-700">
              Optional Notes
              <textarea
                className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm"
                rows={2}
                placeholder="Any special remarks..."
                value={checkoutNotes}
                onChange={(e) => setCheckoutNotes(e.target.value)}
              />
            </label>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
                onClick={() => setShowCheckoutModal(false)}
                disabled={submittingCheckout}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60 shadow-sm"
                onClick={() => void handleRequestCheckout()}
                disabled={submittingCheckout}
              >
                {submittingCheckout ? 'Submitting…' : 'Submit Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 flex justify-around border-t border-slate-200 bg-white py-3 text-xs shadow-lg">
        <a href="/resident" className="font-semibold text-brand">
          Stay
        </a>
        <a href="/resident/invoices" className="text-slate-600 hover:text-slate-900">
          Payments
        </a>
        <span className="text-muted cursor-not-allowed">Complaints</span>
        <span className="text-muted cursor-not-allowed">Profile</span>
      </nav>
    </main>
  );
}
