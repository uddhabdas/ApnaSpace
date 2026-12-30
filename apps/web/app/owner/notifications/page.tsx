'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bell, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';

type NotificationLog = {
  id: string;
  channel: string;
  recipient: string;
  subject?: string | null;
  body: string;
  status: string;
  createdAt: string;
};

export default function NotificationsPage() {
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [channelFilter, setChannelFilter] = useState('ALL');

  // Send Direct Modal
  const [sendOpen, setSendOpen] = useState(false);
  const [channel, setChannel] = useState('WHATSAPP');
  const [recipient, setRecipient] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [sending, setSending] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (channelFilter !== 'ALL') params.set('channel', channelFilter);
      const res = await apiFetch<any>(`/notifications?${params.toString()}`);
      if (res.success) {
        const list = Array.isArray(res.data) ? res.data : res.data?.items || res.data?.data || [];
        setLogs(list);
      } else {
        setError(res.error?.message || 'Failed to load notifications');
      }
    } catch {
      setError('Unable to reach API.');
    } finally {
      setLoading(false);
    }
  }, [channelFilter]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  async function handleSendDirect(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    const res = await apiFetch('/notifications/send-direct', {
      method: 'POST',
      body: JSON.stringify({
        channel,
        recipient: recipient.trim(),
        body: messageBody.trim(),
      }),
    });
    setSending(false);
    if (!res.success) {
      setError(res.error?.message || 'Failed to send notification');
      return;
    }
    setSuccess('Notification dispatched.');
    setSendOpen(false);
    setRecipient('');
    setMessageBody('');
    await loadLogs();
  }

  async function handleSweepReminders() {
    setError(null);
    const res = await apiFetch<{ triggered: number }>('/notifications/sweep-reminders', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (res.success) {
      setSuccess(`Triggered ${res.data?.triggered ?? 0} rent reminders.`);
      await loadLogs();
    } else {
      setError(res.error?.message || 'Failed to trigger reminders');
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle="Track WhatsApp, SMS, and email alerts sent to residents."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => void handleSweepReminders()}>
              Send Rent Reminders
            </Button>
            <Button leftIcon={<Send className="w-4 h-4" />} onClick={() => setSendOpen(true)}>
              Send Message
            </Button>
          </>
        }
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

      <Card padding="none" className="overflow-hidden">
        <div className="p-4 border-b border-surface-border flex items-center justify-between gap-3">
          <CardHeader title="Notification Log" className="mb-0" />
          <div className="w-40">
            <Select
              aria-label="Filter by channel"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
            >
              <option value="ALL">All Channels</option>
              <option value="WHATSAPP">WhatsApp</option>
              <option value="SMS">SMS</option>
              <option value="EMAIL">Email</option>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="p-5">
            <LoadingState label="Loading notifications..." />
          </div>
        ) : logs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Bell className="w-5 h-5" />}
              title="No notifications yet"
              description="Sent alerts and rent reminders will appear here."
            />
          </div>
        ) : (
          <div className="divide-y divide-surface-border">
            {logs.map((log) => (
              <div key={log.id} className="p-4 flex items-start justify-between gap-4 hover:bg-surface">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="brand">{log.channel}</Badge>
                    <span className="text-xs font-semibold text-ink truncate">
                      {log.recipient}
                    </span>
                  </div>
                  <p className="text-xs text-ink-muted mt-1">{log.body}</p>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <Badge variant={log.status === 'SENT' || log.status === 'DELIVERED' ? 'success' : 'warning'}>
                    {log.status}
                  </Badge>
                  <p className="text-[10px] text-ink-light">
                    {new Date(log.createdAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={sendOpen}
        onClose={() => setSendOpen(false)}
        title="Send Direct Notification"
      >
        <form onSubmit={handleSendDirect} className="space-y-4">
          <Select label="Channel" value={channel} onChange={(e) => setChannel(e.target.value)}>
            <option value="WHATSAPP">WhatsApp</option>
            <option value="SMS">SMS</option>
            <option value="EMAIL">Email</option>
          </Select>
          <Input
            label="Recipient (Mobile or Email)"
            required
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="+91 9876543210"
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-ink">Message</label>
            <textarea
              required
              rows={3}
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              className="w-full p-3 rounded-xl border border-surface-border text-xs sm:text-sm text-ink focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              placeholder="Write your announcement or reminder..."
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <Button variant="outline" onClick={() => setSendOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={sending}>
              Send
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
