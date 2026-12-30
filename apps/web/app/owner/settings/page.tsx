'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  User,
  Building2,
  Bell,
  Shield,
  CreditCard,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { LoadingState } from '@/components/ui/LoadingState';

type SettingsTab = 'account' | 'property' | 'notifications' | 'security' | 'billing';

export default function OwnerSettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('account');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [brandName, setBrandName] = useState('');
  const [curfewTime, setCurfewTime] = useState('22:30');
  const [billingDay, setBillingDay] = useState('1');
  const [whatsappReminders, setWhatsappReminders] = useState(true);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        if (typeof window !== 'undefined') {
          const stored = localStorage.getItem('apnaspace_user');
          if (stored) {
            const u = JSON.parse(stored);
            setOwnerName(u.fullName || u.name || '');
            setOwnerEmail(u.email || '');
          }
        }
        const res = await apiFetch<{ data?: { name?: string; settings?: any }; name?: string; settings?: any }>(
          '/tenants/current',
        );
        if (res.success && res.data) {
          const payload = (res.data as any).data || res.data;
          setBrandName(payload.name || '');
          if (payload.settings?.curfewTime) setCurfewTime(payload.settings.curfewTime);
          if (payload.settings?.billingDay) setBillingDay(String(payload.settings.billingDay));
          if (typeof payload.settings?.whatsappReminders === 'boolean') {
            setWhatsappReminders(payload.settings.whatsappReminders);
          }
        }
      } catch {
        setError('Unable to load settings.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccess(null);
    setError(null);
    const res = await apiFetch('/tenants/current/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        name: brandName,
        curfewTime,
        billingDay: Number(billingDay) || 1,
        whatsappReminders,
      }),
    });
    setSaving(false);
    if (!res.success) {
      setError(res.error?.message || 'Failed to save settings');
      return;
    }
    setSuccess('Settings updated successfully.');
  }

  const tabs: Array<{ id: SettingsTab; label: string; icon: typeof User }> = [
    { id: 'account', label: 'Account', icon: User },
    { id: 'property', label: 'Property', icon: Building2 },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'billing', label: 'Billing', icon: CreditCard },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Configure your account, property policies, and notification preferences."
      />

      {success && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading settings..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Vertical Sub-Nav */}
          <Card padding="sm" className="lg:col-span-3">
            <nav className="flex lg:flex-col gap-1 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-brand-light text-brand'
                        : 'text-ink-muted hover:text-ink hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </Card>

          {/* Right Content Card */}
          <Card className="lg:col-span-9">
            {activeTab === 'account' && (
              <form onSubmit={saveSettings} className="space-y-5">
                <CardHeader
                  title="Account Settings"
                  subtitle="Update your account information."
                />
                <div className="flex items-center gap-4">
                  <Avatar name={ownerName || ownerEmail || 'Owner'} size="lg" />
                  <div>
                    <p className="text-sm font-bold text-ink">{ownerName || 'PG Owner'}</p>
                    <p className="text-xs text-ink-muted">{ownerEmail}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Name"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                  />
                  <Input
                    label="Email"
                    type="email"
                    value={ownerEmail}
                    disabled
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" loading={saving}>
                    Update Profile
                  </Button>
                </div>
              </form>
            )}

            {activeTab === 'property' && (
              <form onSubmit={saveSettings} className="space-y-4">
                <CardHeader
                  title="Property Policies"
                  subtitle="Set default brand name, gate curfew, and monthly billing day."
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="PG Brand Name"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                  />
                  <Input
                    label="Night Gate Curfew"
                    type="time"
                    value={curfewTime}
                    onChange={(e) => setCurfewTime(e.target.value)}
                  />
                  <Input
                    label="Monthly Billing Day (1–28)"
                    type="number"
                    min={1}
                    max={28}
                    value={billingDay}
                    onChange={(e) => setBillingDay(e.target.value)}
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" loading={saving}>
                    Save Property Settings
                  </Button>
                </div>
              </form>
            )}

            {activeTab === 'notifications' && (
              <form onSubmit={saveSettings} className="space-y-4">
                <CardHeader
                  title="Notification Settings"
                  subtitle="Control automated rent and checkout alerts."
                />
                <label className="flex items-center gap-2.5 text-xs font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={whatsappReminders}
                    onChange={(e) => setWhatsappReminders(e.target.checked)}
                    className="rounded border-surface-border text-brand focus:ring-brand"
                  />
                  <span>Enable automated WhatsApp &amp; SMS rent reminders</span>
                </label>
                <div className="flex justify-end">
                  <Button type="submit" loading={saving}>
                    Save Preferences
                  </Button>
                </div>
              </form>
            )}

            {activeTab === 'security' && (
              <div className="space-y-4">
                <CardHeader
                  title="Security Settings"
                  subtitle="Manage password and active session security."
                />
                <p className="text-xs text-ink-muted">
                  Your account is protected with Argon2id password hashing and rotating HttpOnly refresh tokens.
                </p>
                <Link href="/login/forgot-password">
                  <Button variant="outline" size="sm">
                    Reset Password
                  </Button>
                </Link>
              </div>
            )}

            {activeTab === 'billing' && (
              <div className="space-y-4">
                <CardHeader
                  title="Billing & Subscription"
                  subtitle="View your SaaS plan and invoices."
                />
                <Link href="/owner/billing">
                  <Button size="sm">Go to Subscription &amp; Billing</Button>
                </Link>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
