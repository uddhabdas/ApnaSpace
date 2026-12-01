'use client';

import { useState } from 'react';
import {
  Settings,
  ShieldCheck,
  Server,
  Lock,
  Globe,
  Bell,
  CreditCard,
  Database,
  Save,
  CheckCircle2,
  X,
  RefreshCw,
  Sliders,
  SlidersHorizontal,
} from 'lucide-react';

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<'general' | 'security' | 'integrations' | 'billing'>('general');
  const [platformName, setPlatformName] = useState('ApnaSpace Platform');
  const [supportEmail, setSupportEmail] = useState('support@apnaspace.app');
  const [subdomainDomain, setSubdomainDomain] = useState('apnaspace.com');
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  // Security config
  const [jwtAccessTtl, setJwtAccessTtl] = useState('15m');
  const [jwtRefreshTtl, setJwtRefreshTtl] = useState('30d');
  const [maxFailedLogins, setMaxFailedLogins] = useState('5');
  const [lockoutDuration, setLockoutDuration] = useState('15');
  const [refreshTokenReuseRevocation, setRefreshTokenReuseRevocation] = useState(true);

  // Integrations
  const [paymentProvider, setPaymentProvider] = useState('Razorpay / Auto UPI');
  const [kycProvider, setKycProvider] = useState('Surepass Aadhaar OCR');
  const [smsProvider, setSmsProvider] = useState('Gupshup WhatsApp API');

  // Billing
  const [platformCommission, setPlatformCommission] = useState('2.0');
  const [payoutSchedule, setPayoutSchedule] = useState('T+1 Daily');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setToastMessage('Platform configuration settings successfully updated.');
      setTimeout(() => setToastMessage(null), 3000);
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
          <button type="button" onClick={() => setToastMessage(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
            Platform Settings &amp; Configuration
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Global controls for multi-tenant routing, security policies, payment gateways, and system parameters.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white font-semibold text-xs shadow-sm transition disabled:opacity-50"
        >
          {saving ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>Save Changes</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 text-xs font-semibold text-slate-500 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`flex items-center gap-2 pb-3 px-2 border-b-2 transition ${
            activeTab === 'general'
              ? 'border-[#1F4B99] text-[#1F4B99]'
              : 'border-transparent hover:text-[#0F172A]'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>General &amp; Branding</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-2 pb-3 px-2 border-b-2 transition ${
            activeTab === 'security'
              ? 'border-[#1F4B99] text-[#1F4B99]'
              : 'border-transparent hover:text-[#0F172A]'
          }`}
        >
          <Lock className="w-4 h-4" />
          <span>Security &amp; Auth</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('integrations')}
          className={`flex items-center gap-2 pb-3 px-2 border-b-2 transition ${
            activeTab === 'integrations'
              ? 'border-[#1F4B99] text-[#1F4B99]'
              : 'border-transparent hover:text-[#0F172A]'
          }`}
        >
          <Server className="w-4 h-4" />
          <span>Integrations &amp; Adapters</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('billing')}
          className={`flex items-center gap-2 pb-3 px-2 border-b-2 transition ${
            activeTab === 'billing'
              ? 'border-[#1F4B99] text-[#1F4B99]'
              : 'border-transparent hover:text-[#0F172A]'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Settlements &amp; Fees</span>
        </button>
      </div>

      {/* Tab Panels */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs">
        {activeTab === 'general' && (
          <form onSubmit={handleSave} className="space-y-6 max-w-2xl">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Platform Display Name
              </label>
              <input
                type="text"
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#1F4B99]/20 focus:border-[#1F4B99]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Central Support Email
              </label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#1F4B99]/20 focus:border-[#1F4B99]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Base Subdomain Zone
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">*.</span>
                <input
                  type="text"
                  value={subdomainDomain}
                  onChange={(e) => setSubdomainDomain(e.target.value)}
                  className="flex-1 px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#1F4B99]/20 focus:border-[#1F4B99]"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Tenant domains resolve against this apex host.</p>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#0F172A]">Platform Maintenance Mode</p>
                <p className="text-[11px] text-slate-500">Temporarily restrict tenant portal access for scheduled migrations.</p>
              </div>
              <button
                type="button"
                onClick={() => setMaintenanceMode(!maintenanceMode)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  maintenanceMode ? 'bg-amber-500' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    maintenanceMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </form>
        )}

        {activeTab === 'security' && (
          <form onSubmit={handleSave} className="space-y-6 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  JWT Access Token TTL
                </label>
                <input
                  type="text"
                  value={jwtAccessTtl}
                  onChange={(e) => setJwtAccessTtl(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl font-mono focus:outline-hidden focus:ring-2 focus:ring-[#1F4B99]/20 focus:border-[#1F4B99]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Refresh Token TTL
                </label>
                <input
                  type="text"
                  value={jwtRefreshTtl}
                  onChange={(e) => setJwtRefreshTtl(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl font-mono focus:outline-hidden focus:ring-2 focus:ring-[#1F4B99]/20 focus:border-[#1F4B99]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Max Failed Logins Before Lockout
                </label>
                <input
                  type="number"
                  value={maxFailedLogins}
                  onChange={(e) => setMaxFailedLogins(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl font-mono focus:outline-hidden focus:ring-2 focus:ring-[#1F4B99]/20 focus:border-[#1F4B99]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1">
                  Lockout Duration (Minutes)
                </label>
                <input
                  type="number"
                  value={lockoutDuration}
                  onChange={(e) => setLockoutDuration(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl font-mono focus:outline-hidden focus:ring-2 focus:ring-[#1F4B99]/20 focus:border-[#1F4B99]"
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#0F172A]">
                    RFC 6819 Refresh Token Reuse Detection
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Immediately revoke all active sessions for a user if an already rotated token is presented.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={refreshTokenReuseRevocation}
                  onChange={(e) => setRefreshTokenReuseRevocation(e.target.checked)}
                  className="w-4 h-4 text-[#1F4B99] rounded border-slate-300 focus:ring-[#1F4B99]"
                />
              </div>
            </div>
          </form>
        )}

        {activeTab === 'integrations' && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Online Payment Gateway Adapter
              </label>
              <select
                value={paymentProvider}
                onChange={(e) => setPaymentProvider(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 text-slate-700 font-medium"
              >
                <option value="Razorpay / Auto UPI">Razorpay PG &amp; Auto UPI Virtual Accounts</option>
                <option value="Cashfree PG">Cashfree Payments</option>
                <option value="Stub (Local Dev Mode)">Stub Adapter (Local Development)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Resident KYC &amp; Verification Provider
              </label>
              <select
                value={kycProvider}
                onChange={(e) => setKycProvider(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 text-slate-700 font-medium"
              >
                <option value="Surepass Aadhaar OCR">Surepass Aadhaar Paperless Offline e-KYC</option>
                <option value="DigiLocker Government API">DigiLocker Citizen Document Pull</option>
                <option value="Stub (Local Dev Mode)">Stub / Manual Verification Mode</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                WhatsApp &amp; SMS Dispatch Gateway
              </label>
              <select
                value={smsProvider}
                onChange={(e) => setSmsProvider(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 text-slate-700 font-medium"
              >
                <option value="Gupshup WhatsApp API">Gupshup Official Enterprise WhatsApp BSP</option>
                <option value="Twilio Messaging">Twilio International SMS</option>
                <option value="Stub (Local Dev Mode)">Stub Adapter (Logs to Console)</option>
              </select>
            </div>
          </div>
        )}

        {activeTab === 'billing' && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Default Platform Commission Rate (%)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={platformCommission}
                  onChange={(e) => setPlatformCommission(e.target.value)}
                  className="w-32 px-3.5 py-2 text-xs border border-slate-200 rounded-xl font-mono focus:outline-hidden focus:ring-2 focus:ring-[#1F4B99]/20 focus:border-[#1F4B99]"
                />
                <span className="text-xs font-bold text-slate-500">% per online collection</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] mb-1">
                Settlement Window to Operator Bank Account
              </label>
              <select
                value={payoutSchedule}
                onChange={(e) => setPayoutSchedule(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 text-slate-700 font-medium"
              >
                <option value="T+1 Daily">T+1 Business Day (Recommended)</option>
                <option value="Instant IMPS">Instant Settlement (0.25% surcharge)</option>
                <option value="Weekly Batch">Weekly Settlement (Every Monday)</option>
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
