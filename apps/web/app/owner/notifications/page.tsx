'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  MessageSquare,
  Smartphone,
  Mail,
  Send,
  Settings,
  Clock,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  X,
  Search,
  Building2,
  Bell,
  AlertCircle,
  Eye,
  SlidersHorizontal,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type NotificationItem = {
  id: string;
  channel: 'WHATSAPP' | 'SMS' | 'EMAIL';
  type: string;
  status: 'PENDING' | 'QUEUED' | 'SENDING' | 'SENT' | 'DELIVERED' | 'FAILED' | 'CANCELLED';
  recipient: string;
  subject: string | null;
  body: string;
  providerMessageId: string | null;
  errorReason: string | null;
  retryCount: number;
  sentAt: string | null;
  createdAt: string;
  metadata?: Record<string, any> | null;
  resident?: {
    id: string;
    user?: {
      name: string;
      phone: string;
      email: string;
    } | null;
  } | null;
};

type NotificationSettings = {
  id: string;
  tenantId: string;
  whatsappEnabled: boolean;
  smsEnabled: boolean;
  emailEnabled: boolean;
  rentReminderDays: number[];
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [channelFilter, setChannelFilter] = useState<'ALL' | 'WHATSAPP' | 'SMS' | 'EMAIL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SENT' | 'QUEUED' | 'SENDING' | 'FAILED'>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Settings state
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // Direct Send state
  const [sendOpen, setSendOpen] = useState(false);
  const [sendChannel, setSendChannel] = useState<'WHATSAPP' | 'SMS' | 'EMAIL'>('WHATSAPP');
  const [sendRecipient, setSendRecipient] = useState('');
  const [sendSubject, setSendSubject] = useState('');
  const [sendBody, setSendBody] = useState('');

  // Selected Detail Modal
  const [selectedNotif, setSelectedNotif] = useState<NotificationItem | null>(null);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (channelFilter !== 'ALL') params.set('channel', channelFilter);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await apiFetch<any>(`/notifications?${params.toString()}`);
      const payload = (res?.data ?? res) as any;
      if (payload && payload.items) {
        setNotifications(payload.items);
        setTotal(payload.total || 0);
      } else if (Array.isArray(payload)) {
        setNotifications(payload);
        setTotal(payload.length);
      }
    } catch (err: any) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [page, channelFilter, statusFilter, search]);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await apiFetch<NotificationSettings>('/notifications/settings');
      if (res?.data) {
        setSettings(res.data);
      } else if (res && !('data' in res)) {
        setSettings(res as any);
      }
    } catch (err) {
      console.error('Failed to load notification settings:', err);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    fetchSettings();
  }, [fetchNotifications, fetchSettings]);

  const handleSaveSettings = async () => {
    if (!settings) return;
    setSavingSettings(true);
    try {
      const res = await apiFetch('/notifications/settings', {
        method: 'PUT',
        body: JSON.stringify({
          whatsappEnabled: settings.whatsappEnabled,
          smsEnabled: settings.smsEnabled,
          emailEnabled: settings.emailEnabled,
          rentReminderDays: settings.rentReminderDays,
        }),
      });
      if (res.error) throw new Error(res.error.message);
      setMessage({ text: 'Notification channel settings updated successfully.', type: 'success' });
      setSettingsOpen(false);
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to update settings', type: 'error' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSendDirect = async () => {
    if (!sendRecipient.trim() || !sendBody.trim()) {
      setMessage({ text: 'Please fill in both recipient and body fields.', type: 'error' });
      return;
    }
    setActionLoading(true);
    try {
      const res = await apiFetch('/notifications/send-direct', {
        method: 'POST',
        body: JSON.stringify({
          channel: sendChannel,
          recipient: sendRecipient.trim(),
          subject: sendSubject.trim() || undefined,
          body: sendBody.trim(),
        }),
      });
      if (res.error) throw new Error(res.error.message);
      setMessage({ text: `Direct ${sendChannel} dispatched successfully.`, type: 'success' });
      setSendOpen(false);
      setSendRecipient('');
      setSendSubject('');
      setSendBody('');
      fetchNotifications();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to dispatch notification', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleRunReminders = async () => {
    if (!confirm('Run automated rent reminders sweep across all active stays now?')) return;
    setActionLoading(true);
    try {
      const res = await apiFetch<{ triggered: number }>('/notifications/sweep-reminders', {
        method: 'POST',
      });
      if (res.error) throw new Error(res.error.message);
      const count = res.data?.triggered ?? 0;
      setMessage({
        text: `Reminders sweep executed successfully. ${count} automated reminder(s) queued.`,
        type: 'success',
      });
      fetchNotifications();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to execute reminders sweep', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  // Metrics
  const totalSent = notifications.filter((n) => n.status === 'SENT' || n.status === 'DELIVERED').length;
  const whatsappCount = notifications.filter((n) => n.channel === 'WHATSAPP').length;
  const smsCount = notifications.filter((n) => n.channel === 'SMS').length;
  const emailCount = notifications.filter((n) => n.channel === 'EMAIL').length;
  const failedCount = notifications.filter((n) => n.status === 'FAILED').length;

  return (
    <main className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Communications &amp; Alerts</h1>
            <span className="rounded-full bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold">
              {total || notifications.length} Messages
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Multi-channel resident communication with WhatsApp primary, SMS fallback, and rent sweep reminders
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => void handleRunReminders()}
            disabled={actionLoading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition disabled:opacity-50"
          >
            <Clock className="w-4 h-4 text-slate-500" />
            <span>Rent Sweep</span>
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition"
          >
            <Settings className="w-4 h-4 text-slate-500" />
            <span>Channel Settings</span>
          </button>
          <button
            onClick={() => setSendOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition"
          >
            <Send className="w-4 h-4" />
            <span>Direct Message</span>
          </button>
        </div>
      </div>

      {/* Alert Banner */}
      {message && (
        <div
          className={`flex items-center justify-between rounded-2xl p-4 text-xs font-semibold shadow-xs ${
            message.type === 'success'
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)} className="text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-subtle hover:border-slate-300 transition group">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Logged</p>
            <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900">{total || notifications.length}</p>
          <span className="text-[10px] text-slate-400 font-medium">All dispatches</span>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-subtle hover:border-emerald-300 transition group">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">WhatsApp</p>
            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-emerald-900">{whatsappCount}</p>
          <span className="text-[10px] text-emerald-600 font-bold">Primary Gateway</span>
        </div>

        <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 shadow-subtle hover:border-blue-300 transition group">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-800">SMS Fallback</p>
            <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-blue-900">{smsCount}</p>
          <span className="text-[10px] text-blue-600 font-medium">Secondary Channel</span>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 shadow-subtle hover:border-indigo-300 transition group">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-800">Email Alerts</p>
            <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-indigo-900">{emailCount}</p>
          <span className="text-[10px] text-indigo-600 font-medium">Receipts &amp; Stays</span>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4 shadow-subtle hover:border-rose-300 transition group">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-800">Failures</p>
            <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-rose-900">{failedCount}</p>
          <span className="text-[10px] text-rose-600 font-medium">Undelivered</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-subtle text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Channel Tabs */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 font-semibold text-xs">
            {(['ALL', 'WHATSAPP', 'SMS', 'EMAIL'] as const).map((ch) => (
              <button
                key={ch}
                onClick={() => {
                  setChannelFilter(ch);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 transition flex items-center gap-1.5 ${
                  channelFilter === ch ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ch === 'WHATSAPP' && <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />}
                {ch === 'SMS' && <Smartphone className="w-3.5 h-3.5 text-blue-600" />}
                {ch === 'EMAIL' && <Mail className="w-3.5 h-3.5 text-indigo-600" />}
                <span>{ch === 'WHATSAPP' ? 'WhatsApp' : ch === 'SMS' ? 'SMS' : ch === 'EMAIL' ? 'Email' : 'All Channels'}</span>
              </button>
            ))}
          </div>

          {/* Status Tabs */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as any);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          >
            <option value="ALL">All Statuses</option>
            <option value="SENT">Sent / Delivered</option>
            <option value="QUEUED">Queued</option>
            <option value="SENDING">Sending</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>

        {/* Search & Refresh */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search recipient or body..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchNotifications()}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <button
            onClick={() => fetchNotifications()}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 transition"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Notifications Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-subtle">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 text-xs text-slate-400">
            <RefreshCw className="w-5 h-5 animate-spin mb-2 text-blue-600" />
            <span>Loading communications history…</span>
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center">
            <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">No notifications found</p>
            <p className="mt-0.5 text-xs text-slate-400">
              Adjust filters or dispatch an ad-hoc WhatsApp message to a resident.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                <tr>
                  <th className="px-5 py-3.5">Channel</th>
                  <th className="px-4 py-3.5">Recipient</th>
                  <th className="px-4 py-3.5">Type &amp; Excerpt</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Sent Timestamp</th>
                  <th className="px-5 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {notifications.map((n) => {
                  const channelBadge =
                    n.channel === 'WHATSAPP'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : n.channel === 'SMS'
                      ? 'bg-blue-50 text-blue-800 border-blue-200'
                      : 'bg-indigo-50 text-indigo-800 border-indigo-200';

                  const statusBadge =
                    n.status === 'SENT' || n.status === 'DELIVERED'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      : n.status === 'SENDING'
                      ? 'bg-blue-100 text-blue-800 border-blue-200'
                      : n.status === 'QUEUED'
                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                      : 'bg-rose-100 text-rose-800 border-rose-200';

                  return (
                    <tr key={n.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${channelBadge}`}>
                          {n.channel === 'WHATSAPP' && <MessageSquare className="w-3 h-3 text-emerald-600" />}
                          {n.channel === 'SMS' && <Smartphone className="w-3 h-3 text-blue-600" />}
                          {n.channel === 'EMAIL' && <Mail className="w-3 h-3 text-indigo-600" />}
                          <span>{n.channel}</span>
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <div className="font-bold text-slate-900">{n.recipient}</div>
                        {n.resident?.user?.name && (
                          <div className="text-[11px] text-slate-400">{n.resident.user.name}</div>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <div className="font-semibold text-slate-800">{n.type}</div>
                        <div className="max-w-md truncate text-[11px] text-slate-500 mt-0.5" title={n.body}>
                          {n.subject ? `[${n.subject}] ` : ''}
                          {n.body}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusBadge}`}>
                          {n.status}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-[11px] text-slate-500 font-medium">
                        {n.sentAt ? new Date(n.sentAt).toLocaleString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        }) : new Date(n.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => setSelectedNotif(n)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition shadow-2xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Settings Modal */}
      {settingsOpen && settings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setSettingsOpen(false)} />
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Communication Channels</h3>
                  <p className="text-[11px] text-slate-500">Configure messaging providers &amp; rent alerts</p>
                </div>
              </div>
              <button onClick={() => setSettingsOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between rounded-2xl border border-slate-100 p-3.5 hover:bg-slate-50 cursor-pointer">
                <div>
                  <div className="font-bold text-xs text-slate-900">WhatsApp Messaging</div>
                  <div className="text-[11px] text-slate-500">Primary delivery channel for stays and bills</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.whatsappEnabled}
                  onChange={(e) => setSettings({ ...settings, whatsappEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between rounded-2xl border border-slate-100 p-3.5 hover:bg-slate-50 cursor-pointer">
                <div>
                  <div className="font-bold text-xs text-slate-900">SMS Gateway</div>
                  <div className="text-[11px] text-slate-500">Fallback when WhatsApp delivery fails</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.smsEnabled}
                  onChange={(e) => setSettings({ ...settings, smsEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between rounded-2xl border border-slate-100 p-3.5 hover:bg-slate-50 cursor-pointer">
                <div>
                  <div className="font-bold text-xs text-slate-900">Email Alerts</div>
                  <div className="text-[11px] text-slate-500">Invoices, monthly receipts, and settlements</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.emailEnabled}
                  onChange={(e) => setSettings({ ...settings, emailEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </label>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3.5">
                <div className="font-bold text-xs text-slate-900">Rent Due Reminder Schedule</div>
                <div className="text-[11px] text-slate-500 mb-2">Automated alerts sent prior to due date</div>
                <div className="flex flex-wrap gap-1.5">
                  {[7, 3, 1].map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center rounded-lg bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700"
                    >
                      {d} days before
                    </span>
                  ))}
                  <span className="inline-flex items-center rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                    On Due Date
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setSettingsOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                onClick={() => void handleSaveSettings()}
                disabled={savingSettings}
                className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition shadow-sm disabled:opacity-75"
              >
                {savingSettings ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Direct Send Modal */}
      {sendOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setSendOpen(false)} />
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Direct Message</h3>
                  <p className="text-[11px] text-slate-500">Dispatch an ad-hoc message or announcement</p>
                </div>
              </div>
              <button onClick={() => setSendOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Delivery Channel
                </label>
                <div className="flex gap-2">
                  {(['WHATSAPP', 'SMS', 'EMAIL'] as const).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setSendChannel(ch)}
                      className={`flex-1 rounded-xl border py-2 text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        sendChannel === ch
                          ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-2xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                      }`}
                    >
                      {ch === 'WHATSAPP' && <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />}
                      {ch === 'SMS' && <Smartphone className="w-3.5 h-3.5 text-blue-600" />}
                      {ch === 'EMAIL' && <Mail className="w-3.5 h-3.5 text-indigo-600" />}
                      <span>{ch === 'WHATSAPP' ? 'WhatsApp' : ch === 'SMS' ? 'SMS' : 'Email'}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Recipient ({sendChannel === 'EMAIL' ? 'Email Address' : 'Mobile Number'})
                </label>
                <input
                  type={sendChannel === 'EMAIL' ? 'email' : 'tel'}
                  placeholder={sendChannel === 'EMAIL' ? 'resident@example.com' : '+919876543210'}
                  value={sendRecipient}
                  onChange={(e) => setSendRecipient(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              {sendChannel === 'EMAIL' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject Line
                  </label>
                  <input
                    type="text"
                    placeholder="Notice from ApnaSpace Management"
                    value={sendSubject}
                    onChange={(e) => setSendSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Message Body
                </label>
                <textarea
                  rows={4}
                  placeholder="Type message content here..."
                  value={sendBody}
                  onChange={(e) => setSendBody(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setSendOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                onClick={() => void handleSendDirect()}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition shadow-sm disabled:opacity-75"
              >
                {actionLoading ? 'Dispatching...' : 'Dispatch Message'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedNotif && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setSelectedNotif(null)} />
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl z-10 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Notification Details</h3>
                  <p className="text-[11px] text-slate-500 font-mono">ID: {selectedNotif.id}</p>
                </div>
              </div>
              <button onClick={() => setSelectedNotif(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 text-xs p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <div>
                  <span className="text-slate-400 font-medium">Channel:</span>{' '}
                  <span className="font-bold text-slate-900">{selectedNotif.channel}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">Status:</span>{' '}
                  <span className="font-bold text-slate-900">{selectedNotif.status}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">Recipient:</span>{' '}
                  <span className="font-bold text-slate-900">{selectedNotif.recipient}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">Type:</span>{' '}
                  <span className="font-bold text-slate-900">{selectedNotif.type}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">Sent At:</span>{' '}
                  <span className="text-slate-900 font-medium">
                    {selectedNotif.sentAt ? new Date(selectedNotif.sentAt).toLocaleString() : 'Not sent'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">Provider ID:</span>{' '}
                  <span className="font-mono text-slate-900">{selectedNotif.providerMessageId || 'N/A'}</span>
                </div>
              </div>

              {selectedNotif.errorReason && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800 border border-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span><strong>Error:</strong> {selectedNotif.errorReason}</span>
                </div>
              )}

              {selectedNotif.subject && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Subject</div>
                  <div className="rounded-xl bg-slate-50 p-2.5 text-xs text-slate-800 font-semibold border border-slate-100">
                    {selectedNotif.subject}
                  </div>
                </div>
              )}

              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Message Body</div>
                <div className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs text-slate-800 border border-slate-100">
                  {selectedNotif.body}
                </div>
              </div>

              {selectedNotif.metadata && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Payload Metadata</div>
                  <pre className="max-h-40 overflow-x-auto rounded-xl bg-slate-900 p-3 text-[11px] text-emerald-400 font-mono">
                    {JSON.stringify(selectedNotif.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setSelectedNotif(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
