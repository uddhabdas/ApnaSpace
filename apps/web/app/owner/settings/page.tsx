'use client';

import { useState, useEffect } from 'react';
import {
  Building2,
  Save,
  CheckCircle2,
  Clock,
  ShieldCheck,
  CreditCard,
  Phone,
  Mail,
  MapPin,
  Palette,
  FileText,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

export default function OwnerSettingsPage() {
  const [displayName, setDisplayName] = useState('Demo PG Alpha');
  const [tagline, setTagline] = useState('Comfortable & Secure Co-Living for Professionals');
  const [phone, setPhone] = useState('+919876543210');
  const [email, setEmail] = useState('contact@demopgalpha.example');
  const [city, setCity] = useState('Hyderabad');
  const [address, setAddress] = useState('Plot 42, Hitech City Main Road, Madhapur');
  
  // Rules & Curfew
  const [gateClosingTime, setGateClosingTime] = useState('23:00');
  const [visitorAllowed, setVisitorAllowed] = useState(true);
  const [visitorCurfew, setVisitorCurfew] = useState('20:00');

  // Billing & Compliance
  const [billingDay, setBillingDay] = useState(1);
  const [gracePeriodDays, setGracePeriodDays] = useState(5);
  const [kycMandatory, setKycMandatory] = useState(true);
  const [agreementMandatory, setAgreementMandatory] = useState(true);
  const [paymentBeforeCheckin, setPaymentBeforeCheckin] = useState(true);

  // Status
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Load existing settings if stored in localStorage
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('apnaspace_owner_settings');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed.displayName) setDisplayName(parsed.displayName);
          if (parsed.tagline) setTagline(parsed.tagline);
          if (parsed.phone) setPhone(parsed.phone);
          if (parsed.email) setEmail(parsed.email);
          if (parsed.city) setCity(parsed.city);
          if (parsed.address) setAddress(parsed.address);
          if (parsed.gateClosingTime) setGateClosingTime(parsed.gateClosingTime);
          if (parsed.billingDay !== undefined) setBillingDay(parsed.billingDay);
        } catch {
          // ignore
        }
      }
    }
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);

    const payload = {
      displayName,
      tagline,
      phone,
      email,
      city,
      address,
      gateClosingTime,
      visitorAllowed,
      visitorCurfew,
      billingDay,
      gracePeriodDays,
      kycMandatory,
      agreementMandatory,
      paymentBeforeCheckin,
    };

    if (typeof window !== 'undefined') {
      localStorage.setItem('apnaspace_owner_settings', JSON.stringify(payload));
    }

    setTimeout(() => {
      setSaving(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 4000);
    }, 600);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">PG &amp; Branch Settings</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Configure your coliving brand profile, gate timings, billing schedule, and compliance rules.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold shadow-sm transition disabled:opacity-75"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </div>

      {saved && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Settings saved successfully! Your PG profile and operational rules have been updated.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Brand & Business Info */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-subtle space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Property Branding &amp; Public Information</h2>
              <p className="text-[11px] text-slate-500">Visible to prospective residents on discovery and rental agreements</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">PG Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City / Region</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline / Motto</label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Management Contact Phone</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Support Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Physical Address</label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Gate Hours & House Rules */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-subtle space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Gate Timings &amp; Curfew Policy</h2>
              <p className="text-[11px] text-slate-500">Automated gate check rules notified to all residents</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Night Gate Closing Time</label>
              <input
                type="time"
                value={gateClosingTime}
                onChange={(e) => setGateClosingTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <p className="text-[10px] text-slate-400 mt-1">Late arrivals require manager notice</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Visitor Entry Permitted</label>
              <select
                value={visitorAllowed ? 'YES' : 'NO'}
                onChange={(e) => setVisitorAllowed(e.target.value === 'YES')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                <option value="YES">Allowed in Common Lounge</option>
                <option value="NO">No Outside Visitors</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Visitor Departure Deadline</label>
              <input
                type="time"
                value={visitorCurfew}
                onChange={(e) => setVisitorCurfew(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Finance & Compliance */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-subtle space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Billing Schedule &amp; Resident Verification</h2>
              <p className="text-[11px] text-slate-500">Automated invoice cycle and safety policies</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Billing Cycle Day</label>
              <select
                value={billingDay}
                onChange={(e) => setBillingDay(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                <option value={1}>1st of every month</option>
                <option value={5}>5th of every month</option>
                <option value={10}>10th of every month</option>
                <option value={15}>15th of every month</option>
              </select>
              <p className="text-[10px] text-slate-400 mt-1">When auto-invoices are issued</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Grace Period Days</label>
              <input
                type="number"
                min={1}
                max={15}
                value={gracePeriodDays}
                onChange={(e) => setGracePeriodDays(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <p className="text-[10px] text-slate-400 mt-1">Days before late fee applies</p>
            </div>
          </div>

          <div className="pt-2 space-y-3">
            <label className="flex items-center gap-3 p-3 rounded-2xl border border-slate-100 hover:bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={kycMandatory}
                onChange={(e) => setKycMandatory(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
              />
              <div>
                <p className="text-xs font-bold text-slate-800">Mandatory Government KYC Verification</p>
                <p className="text-[11px] text-slate-500">Require Aadhaar / Passport ID before bed key handover</p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-2xl border border-slate-100 hover:bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={agreementMandatory}
                onChange={(e) => setAgreementMandatory(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
              />
              <div>
                <p className="text-xs font-bold text-slate-800">Digital Stay Agreement Acceptance</p>
                <p className="text-[11px] text-slate-500">Tenants must accept house rules and 30-day notice policy online</p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-2xl border border-slate-100 hover:bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={paymentBeforeCheckin}
                onChange={(e) => setPaymentBeforeCheckin(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
              />
              <div>
                <p className="text-xs font-bold text-slate-800">Strict Advance Rent / Deposit Clearance</p>
                <p className="text-[11px] text-slate-500">Require advance rent and deposit payment before check-in activation</p>
              </div>
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold shadow-sm transition"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
