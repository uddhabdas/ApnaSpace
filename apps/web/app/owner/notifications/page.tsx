'use client';

import { useCallback, useEffect, useState } from 'react';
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
  }, [fetchNotifications]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSaveSettings = async () => {
    if (!settings) return;
    setSavingSettings(true);
    try {
      const updated = await apiFetch<NotificationSettings>('/notifications/settings', {
        method: 'PUT',
        body: JSON.stringify({
          whatsappEnabled: settings.whatsappEnabled,
          smsEnabled: settings.smsEnabled,
          emailEnabled: settings.emailEnabled,
          rentReminderDays: settings.rentReminderDays,
        }),
      });
      if (updated?.data) {
        setSettings(updated.data);
        setSettingsOpen(false);
        setMessage({ text: 'Notification settings updated successfully', type: 'success' });
      } else {
        setMessage({ text: updated?.error?.message || 'Failed to update settings', type: 'error' });
      }
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to update settings', type: 'error' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSendDirect = async () => {
    if (!sendRecipient.trim() || !sendBody.trim()) {
      setMessage({ text: 'Recipient and message body are required', type: 'error' });
      return;
    }
    setActionLoading(true);
    try {
      await apiFetch('/notifications/send', {
        method: 'POST',
        body: JSON.stringify({
          channel: sendChannel,
          recipientPhone: sendChannel !== 'EMAIL' ? sendRecipient : undefined,
          recipientEmail: sendChannel === 'EMAIL' ? sendRecipient : undefined,
          subject: sendSubject.trim() || undefined,
          body: sendBody.trim(),
        }),
      });
      setSendOpen(false);
      setSendRecipient('');
      setSendSubject('');
      setSendBody('');
      setMessage({ text: 'Notification queued and sent successfully', type: 'success' });
      fetchNotifications();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to send notification', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleRunReminders = async () => {
    setActionLoading(true);
    try {
      const res = await apiFetch<{ remindersDispatched: number }>('/notifications/reminders/run', {
        method: 'POST',
      });
      const count = res?.data?.remindersDispatched ?? (res as any)?.remindersDispatched ?? 0;
      setMessage({
        text: `Reminders sweep executed! Dispatched ${count} reminders.`,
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notifications & Communication</h1>
          <p className="mt-1 text-sm text-slate-500">
            Automated WhatsApp messaging with SMS fallback, stay updates, and automated rent reminders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleRunReminders}
            disabled={actionLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            ⏰ Run Reminders Sweep
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            ⚙️ Channels Settings
          </button>
          <button
            onClick={() => setSendOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-emerald-700"
          >
            ✉️ Send Direct Message
          </button>
        </div>
      </div>

      {/* Alert Banner */}
      {message && (
        <div
          className={`flex items-center justify-between rounded-lg p-4 text-sm ${
            message.type === 'success'
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className="font-semibold hover:opacity-75">
            ✕
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Total Notifications</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{total || notifications.length}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-800">WhatsApp (Primary)</p>
            <span className="text-xs font-bold text-emerald-600">Active</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-950">{whatsappCount}</p>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-sky-800">SMS (Fallback)</p>
          <p className="mt-2 text-2xl font-bold text-sky-950">{smsCount}</p>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-indigo-800">Email Channel</p>
          <p className="mt-2 text-2xl font-bold text-indigo-950">{emailCount}</p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-rose-800">Delivery Failures</p>
          <p className="mt-2 text-2xl font-bold text-rose-950">{failedCount}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Channel Tabs */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium">
            {(['ALL', 'WHATSAPP', 'SMS', 'EMAIL'] as const).map((ch) => (
              <button
                key={ch}
                onClick={() => {
                  setChannelFilter(ch);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 transition-all ${
                  channelFilter === ch ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ch === 'WHATSAPP' ? '💬 WhatsApp' : ch === 'SMS' ? '📱 SMS' : ch === 'EMAIL' ? '📧 Email' : 'All Channels'}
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
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="SENT">Sent / Delivered</option>
            <option value="QUEUED">Queued</option>
            <option value="SENDING">Sending</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>

        {/* Search & Refresh */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Search recipient, body..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchNotifications()}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 sm:w-64"
          />
          <button
            onClick={() => fetchNotifications()}
            className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:bg-slate-100"
            title="Refresh"
          >
            🔄
          </button>
        </div>
      </div>

      {/* Notifications Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center p-12 text-sm text-slate-500">
            <span className="inline-block animate-spin mr-2">⏳</span> Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-base font-semibold text-slate-700">No notifications found</p>
            <p className="mt-1 text-sm text-slate-500">Try adjusting your filters or send a test direct message.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-4 py-3">Type & Details</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Provider ID</th>
                  <th className="px-4 py-3">Sent At</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {notifications.map((n) => {
                  const channelBadge =
                    n.channel === 'WHATSAPP'
                      ? 'bg-emerald-100 text-emerald-800'
                      : n.channel === 'SMS'
                      ? 'bg-sky-100 text-sky-800'
                      : 'bg-indigo-100 text-indigo-800';

                  const statusBadge =
                    n.status === 'SENT' || n.status === 'DELIVERED'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      : n.status === 'SENDING'
                      ? 'bg-blue-100 text-blue-800 border-blue-200'
                      : n.status === 'QUEUED'
                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                      : 'bg-rose-100 text-rose-800 border-rose-200';

                  return (
                    <tr key={n.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${channelBadge}`}>
                          {n.channel === 'WHATSAPP' ? '💬 WhatsApp' : n.channel === 'SMS' ? '📱 SMS' : '📧 Email'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{n.recipient}</div>
                        {n.resident?.user?.name && (
                          <div className="text-xs text-slate-500">{n.resident.user.name}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800 text-xs">{n.type}</div>
                        <div className="max-w-md truncate text-xs text-slate-500" title={n.body}>
                          {n.subject ? `[${n.subject}] ` : ''}
                          {n.body}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadge}`}>
                          {n.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">
                        {n.providerMessageId ? n.providerMessageId.slice(0, 16) + '...' : '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {n.sentAt ? new Date(n.sentAt).toLocaleString() : new Date(n.createdAt).toLocaleTimeString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setSelectedNotif(n)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          View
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Tenant Channel Settings</h2>
            <p className="mt-1 text-xs text-slate-500">
              Configure communication channels and automated alert preferences.
            </p>

            <div className="mt-5 space-y-4">
              <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                <div>
                  <div className="font-medium text-sm text-slate-900">WhatsApp Messaging</div>
                  <div className="text-xs text-slate-500">Primary delivery channel for stays and bills</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.whatsappEnabled}
                  onChange={(e) => setSettings({ ...settings, whatsappEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                <div>
                  <div className="font-medium text-sm text-slate-900">SMS Gateway</div>
                  <div className="text-xs text-slate-500">Fallback when WhatsApp delivery fails</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.smsEnabled}
                  onChange={(e) => setSettings({ ...settings, smsEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                <div>
                  <div className="font-medium text-sm text-slate-900">Email Gateway</div>
                  <div className="text-xs text-slate-500">Invoices, monthly receipts, and settlements</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.emailEnabled}
                  onChange={(e) => setSettings({ ...settings, emailEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
              </label>

              <div className="rounded-xl border border-slate-200 p-3">
                <div className="font-medium text-sm text-slate-900">Rent Due Reminder Schedule</div>
                <div className="text-xs text-slate-500 mb-2">Automated alerts sent prior to due date (days)</div>
                <div className="flex gap-2">
                  {[7, 3, 1].map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                    >
                      {d} days before
                    </span>
                  ))}
                  <span className="inline-flex items-center rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    On Due Date
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveSettings}
                disabled={savingSettings}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white shadow hover:bg-emerald-700 disabled:opacity-50"
              >
                {savingSettings ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Direct Send Modal */}
      {sendOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Send Direct Notification</h2>
            <p className="mt-1 text-xs text-slate-500">
              Send an ad-hoc message or announcement to a resident.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Channel
                </label>
                <div className="flex gap-2">
                  {(['WHATSAPP', 'SMS', 'EMAIL'] as const).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setSendChannel(ch)}
                      className={`flex-1 rounded-lg border py-2 text-xs font-medium transition-all ${
                        sendChannel === ch
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {ch === 'WHATSAPP' ? '💬 WhatsApp' : ch === 'SMS' ? '📱 SMS' : '📧 Email'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Recipient ({sendChannel === 'EMAIL' ? 'Email Address' : 'Mobile Number'})
                </label>
                <input
                  type={sendChannel === 'EMAIL' ? 'email' : 'tel'}
                  placeholder={sendChannel === 'EMAIL' ? 'resident@example.com' : '+919876543210'}
                  value={sendRecipient}
                  onChange={(e) => setSendRecipient(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {sendChannel === 'EMAIL' && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    placeholder="Important Notice from ApnaSpace Management"
                    value={sendSubject}
                    onChange={(e) => setSendSubject(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Message Body
                </label>
                <textarea
                  rows={4}
                  placeholder="Type your message here..."
                  value={sendBody}
                  onChange={(e) => setSendBody(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setSendOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSendDirect}
                disabled={actionLoading}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white shadow hover:bg-emerald-700 disabled:opacity-50"
              >
                {actionLoading ? 'Dispatching...' : 'Dispatch Message'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedNotif && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-slate-900">Notification Details</h3>
                <p className="text-xs text-slate-500">ID: {selectedNotif.id}</p>
              </div>
              <button
                onClick={() => setSelectedNotif(null)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="font-medium text-slate-500">Channel:</span>{' '}
                  <span className="font-semibold text-slate-900">{selectedNotif.channel}</span>
                </div>
                <div>
                  <span className="font-medium text-slate-500">Status:</span>{' '}
                  <span className="font-semibold text-slate-900">{selectedNotif.status}</span>
                </div>
                <div>
                  <span className="font-medium text-slate-500">Recipient:</span>{' '}
                  <span className="font-semibold text-slate-900">{selectedNotif.recipient}</span>
                </div>
                <div>
                  <span className="font-medium text-slate-500">Type:</span>{' '}
                  <span className="font-semibold text-slate-900">{selectedNotif.type}</span>
                </div>
                <div>
                  <span className="font-medium text-slate-500">Sent At:</span>{' '}
                  <span className="text-slate-900">
                    {selectedNotif.sentAt ? new Date(selectedNotif.sentAt).toLocaleString() : 'Not sent'}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-slate-500">Provider Message ID:</span>{' '}
                  <span className="font-mono text-slate-900">{selectedNotif.providerMessageId || 'N/A'}</span>
                </div>
              </div>

              {selectedNotif.errorReason && (
                <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-800 border border-rose-200">
                  <span className="font-semibold">Error Reason:</span> {selectedNotif.errorReason}
                </div>
              )}

              {selectedNotif.subject && (
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Subject</div>
                  <div className="mt-1 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-800 font-medium">
                    {selectedNotif.subject}
                  </div>
                </div>
              )}

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Message Body</div>
                <div className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs text-slate-800 border border-slate-200">
                  {selectedNotif.body}
                </div>
              </div>

              {selectedNotif.metadata && (
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Payload Metadata</div>
                  <pre className="mt-1 max-h-40 overflow-x-auto rounded-lg bg-slate-900 p-3 text-[11px] text-emerald-400 font-mono">
                    {JSON.stringify(selectedNotif.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedNotif(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
