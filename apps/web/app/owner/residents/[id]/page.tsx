'use client';

import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type StaySummary = {
  id: string;
  rentPaise: number;
  depositPaise: number;
  status: string;
  checkInDate?: string | null;
  actualCheckout?: string | null;
  expectedCheckout?: string | null;
  property?: { name: string } | null;
  bed?: { id: string; label: string; room?: { number: string; floor?: { number: string; building?: { name: string; property?: { name: string } } } | null } | null } | null;
  deposits?: Array<{ id: string; amountPaise: number; heldPaise: number; refundedPaise: number }>;
  invoices?: Array<{ id: string; number: string; status: string; totalPaise: number; paidPaise: number }>;
};

type ResidentDetail = {
  id: string;
  mobile: string;
  lifecycleStatus: string;
  expectedCheckIn: string | null;
  profile: { fullName: string | null } | null;
  userId?: string | null;
  kyc?: Array<{ id: string; status: string; verifiedAt?: string | null }>;
  stays: Array<{
    id: string;
    rentPaise: number;
    depositPaise: number;
    property: { name: string } | null;
    bed: { id: string; label: string; room: { number: string } | null } | null;
  }>;
};

type InvoiceRow = {
  id: string;
  number: string;
  status: string;
  totalPaise: number;
  paidPaise?: number;
  dueDate: string | null;
};

const checkinEligible = (s: string) =>
  ['READY_FOR_CHECKIN', 'BED_ALLOCATED', 'PAYMENT_PENDING', 'AGREEMENT_PENDING'].includes(s);

export default function ResidentDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<ResidentDetail | null>(null);
  const [stay, setStay] = useState<StaySummary | null>(null);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [rentRupees, setRentRupees] = useState('');
  const [depositRupees, setDepositRupees] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [confirmCheckin, setConfirmCheckin] = useState(false);
  const [checkinNotes, setCheckinNotes] = useState('');

  const token = () => localStorage.getItem('apnaspace_access_token') ?? undefined;

  const load = useCallback(async () => {
    const res = await apiFetch<ResidentDetail>(`/residents/${params.id}`, { token: token() });
    if (!res.success) {
      setError(res.error?.message ?? 'Failed to load');
      return;
    }
    setData(res.data);
    const stayRes = await apiFetch<StaySummary>(`/residents/${params.id}/stay`, { token: token() });
    if (stayRes.success) {
      setStay(stayRes.data);
      setRentRupees(String((stayRes.data.rentPaise ?? 0) / 100));
      setDepositRupees(String((stayRes.data.depositPaise ?? 0) / 100));
      const inv = await apiFetch<InvoiceRow[]>(`/invoices?stayId=${stayRes.data.id}&limit=20`, {
        token: token(),
      });
      if (inv.success) setInvoices(inv.data);
    } else {
      setStay(null);
      setInvoices([]);
    }
    setError(null);
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveTerms() {
    if (!stay) return;
    setMessage(null);
    const res = await apiFetch(`/stays/${stay.id}/terms`, {
      method: 'PATCH',
      token: token(),
      body: JSON.stringify({
        rentPaise: Math.round(Number(rentRupees) * 100),
        depositPaise: Math.round(Number(depositRupees) * 100),
      }),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Update terms failed');
      return;
    }
    setMessage('Stay terms updated (historical invoices unchanged)');
    await load();
  }

  async function generateInvoice() {
    if (!stay) return;
    setMessage(null);
    const res = await apiFetch(`/stays/${stay.id}/invoices/generate`, {
      method: 'POST',
      token: token(),
      body: JSON.stringify({}),
    });
    if (!res.success) {
      setError(res.error?.message ?? 'Generate failed');
      return;
    }
    setMessage(
      (res as { meta?: { created?: boolean } }).meta?.created === false
        ? 'Invoice already exists for this period'
        : 'DRAFT invoice created',
    );
    await load();
  }

  async function issueInvoice(id: string) {
    const res = await apiFetch(`/invoices/${id}/issue`, { method: 'POST', token: token() });
    if (!res.success) {
      setError(res.error?.message ?? 'Issue failed');
      return;
    }
    setMessage('Invoice issued');
    await load();
  }

  async function doCheckIn() {
    if (!data) return;
    setCheckingIn(true);
    setError(null);
    setMessage(null);
    const res = await apiFetch(`/residents/${data.id}/check-in`, {
      method: 'POST',
      token: token(),
      body: JSON.stringify({
        notes: checkinNotes.trim() || undefined,
      }),
    });
    setCheckingIn(false);
    setConfirmCheckin(false);
    if (!res.success) {
      setError(res.error?.message ?? 'Check-in failed');
      return;
    }
    setMessage('Check-in completed successfully');
    await load();
  }

  const displayStay = stay ?? data?.stays?.[0];
  const kycVerified =
    !!data?.kyc?.some((k: { status: string }) => k.status === 'VERIFIED');
  const unpaidInvoices = invoices.some((inv) =>
    ['ISSUED', 'PARTIALLY_PAID', 'OVERDUE'].includes(inv.status),
  );
  const canCheckIn = !!data && !!stay && checkinEligible(data.lifecycleStatus);

  const bedId = stay?.bed?.id;

  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-semibold">Resident</h1>
      {error && <p className="text-sm text-amber-800">{error}</p>}
      {message && <p className="text-sm text-emerald-800">{message}</p>}
      {data && (
        <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-6 text-sm">
          <p>
            <span className="text-muted">Name:</span> {data.profile?.fullName ?? '—'}
          </p>
          <p>
            <span className="text-muted">Mobile:</span> {data.mobile}
          </p>
          <p>
            <span className="text-muted">Status:</span>{' '}
            <span className="font-medium">{data.lifecycleStatus}</span>
          </p>
          <p>
            <span className="text-muted">KYC:</span>{' '}
            {kycVerified ? (
              <span className="text-emerald-700 font-medium">VERIFIED</span>
            ) : (
              <span className="text-amber-700">PENDING / NOT VERIFIED</span>
            )}
          </p>
          <p>
            <span className="text-muted">Property:</span> {displayStay?.property?.name ?? '—'}
          </p>
          <p>
            <span className="text-muted">Room / Bed:</span>{' '}
            {displayStay?.bed
              ? `${displayStay.bed.room?.number ?? '?'} / ${displayStay.bed.label}${
                  bedId ? ` — ` : ''
                }${bedId ? (
                  <a className="text-brand" href={`/owner/beds/${bedId}`}>(history)</a>
                ) : ''}`
              : 'Waiting for bed allocation'}
          </p>
          <p>
            <span className="text-muted">Expected check-in:</span>{' '}
            {data.expectedCheckIn ? new Date(data.expectedCheckIn).toLocaleDateString() : '—'}
          </p>
          <p>
            <span className="text-muted">Invoice status:</span>{' '}
            {invoices.length === 0 ? (
              <span className="text-amber-700">No invoices yet</span>
            ) : unpaidInvoices ? (
              <span className="text-amber-700">Outstanding — action required before check-in</span>
            ) : (
              <span className="text-emerald-700">Up-to-date</span>
            )}
          </p>
          {stay?.deposits?.[0] ? (
            <p>
              <span className="text-muted">Deposit:</span> ₹
              {((stay.deposits[0].amountPaise ?? 0) / 100).toFixed(2)} (held ₹
              {((stay.deposits[0].heldPaise ?? 0) / 100).toFixed(2)}, refunded ₹
              {((stay.deposits[0].refundedPaise ?? 0) / 100).toFixed(2)})
            </p>
          ) : null}
        </div>
      )}

      {canCheckIn && !confirmCheckin && (
        <section className="rounded-lg border border-emerald-200 bg-emerald-50 p-5">
          <h2 className="font-medium text-emerald-900">Ready for check-in</h2>
          <p className="mt-1 text-sm text-emerald-900/80">
            Review resident, bed and payment summary above. Confirm check-in below.
          </p>
          <button
            type="button"
            className="mt-3 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            onClick={() => setConfirmCheckin(true)}
          >
            Check In {data?.profile?.fullName ?? 'Resident'}
          </button>
        </section>
      )}

      {confirmCheckin && data && displayStay && (
        <section className="rounded-xl border border-slate-300 bg-white p-5 shadow-sm space-y-3">
          <h2 className="font-semibold">Confirm check-in</h2>
          <dl className="grid gap-2 text-sm md:grid-cols-2">
            <div><span className="text-muted">Resident:</span> {data.profile?.fullName ?? '—'} · {data.mobile}</div>
            <div><span className="text-muted">Property:</span> {displayStay.property?.name ?? '—'}</div>
            <div><span className="text-muted">Room / Bed:</span> {displayStay.bed ? `${displayStay.bed.room?.number ?? '?'} / ${displayStay.bed.label}` : '—'}</div>
            <div><span className="text-muted">Check-in time:</span> {new Date().toLocaleString()}</div>
            <div><span className="text-muted">Payment:</span> {unpaidInvoices ? '⚠ Outstanding' : '✓ Up-to-date'}</div>
            <div><span className="text-muted">KYC:</span> {kycVerified ? '✓ Verified' : '⚠ NOT verified'}</div>
          </dl>
          <label className="block text-sm">
            Notes (optional)
            <textarea
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              rows={2}
              value={checkinNotes}
              onChange={(e) => setCheckinNotes(e.target.value)}
              placeholder="Key handover at reception..."
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              onClick={() => void doCheckIn()}
              disabled={checkingIn}
            >
              {checkingIn ? 'Processing…' : 'Confirm check-in'}
            </button>
            <button
              type="button"
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
              onClick={() => setConfirmCheckin(false)}
              disabled={checkingIn}
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {stay && (
        <section className="space-y-3 rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="font-medium">Stay financial terms</h2>
          <p className="text-sm text-muted">
            Changing rent here never rewrites issued invoices. Amounts are stored in paise.
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            <label className="text-sm">
              Monthly rent (₹)
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                value={rentRupees}
                onChange={(e) => setRentRupees(e.target.value)}
              />
            </label>
            <label className="text-sm">
              Deposit (₹)
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                value={depositRupees}
                onChange={(e) => setDepositRupees(e.target.value)}
              />
            </label>
            <div className="flex items-end gap-2">
              <button
                type="button"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                onClick={() => void saveTerms()}
              >
                Save terms
              </button>
              <button
                type="button"
                className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white"
                onClick={() => void generateInvoice()}
              >
                Generate invoice
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-100">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Number</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Total</th>
                  <th className="px-3 py-2 font-medium">Paid</th>
                  <th className="px-3 py-2 font-medium">Due</th>
                  <th className="px-3 py-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">{inv.number}</td>
                    <td className="px-3 py-2">{inv.status}</td>
                    <td className="px-3 py-2">₹{(inv.totalPaise / 100).toFixed(2)}</td>
                    <td className="px-3 py-2">₹{((inv.paidPaise ?? 0) / 100).toFixed(2)}</td>
                    <td className="px-3 py-2">
                      {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-3 py-2">
                      {inv.status === 'DRAFT' && (
                        <button
                          type="button"
                          className="text-brand hover:underline"
                          onClick={() => void issueInvoice(inv.id)}
                        >
                          Issue
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {invoices.length === 0 && (
                  <tr>
                    <td className="px-3 py-3 text-muted" colSpan={6}>
                      No invoices yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}

