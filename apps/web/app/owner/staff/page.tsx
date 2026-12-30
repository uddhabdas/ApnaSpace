'use client';

import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Trash2, CheckCircle2, AlertCircle, UserCog } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { STAFF_ROLE_OPTIONS } from '@/lib/constants';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';

type StaffMember = {
  id: string;
  userId?: string;
  roleCode?: string;
  role?: string;
  email?: string | null;
  mobile?: string | null;
  status?: string;
  userStatus?: string;
};

export default function StaffManagementPage() {
  const [items, setItems] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleCode, setRoleCode] = useState<'PG_MANAGER' | 'PG_STAFF'>('PG_MANAGER');
  const [submitting, setSubmitting] = useState(false);

  const [removing, setRemoving] = useState<StaffMember | null>(null);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<any>('/staff');
      if (res.success) {
        const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
        setItems(list);
      } else {
        setError(res.error?.message || 'Failed to load staff');
      }
    } catch {
      setError('Unable to reach API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await apiFetch('/staff', {
      method: 'POST',
      body: JSON.stringify({
        mobile: mobile.trim(),
        ...(email.trim() ? { email: email.trim() } : {}),
        password,
        roleCode,
      }),
    });
    setSubmitting(false);
    if (!res.success) {
      setError(res.error?.message || 'Failed to invite staff');
      return;
    }
    setSuccess(`Invited staff member (${mobile.trim()}).`);
    setInviteOpen(false);
    setMobile('');
    setEmail('');
    setPassword('');
    await loadStaff();
  }

  async function handleToggleStatus(member: StaffMember) {
    const current = (member.status || member.userStatus || 'ACTIVE').toUpperCase();
    const nextStatus = current === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const res = await apiFetch(`/staff/${member.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.success) {
      setError(res.error?.message || 'Failed to update staff status');
      return;
    }
    setSuccess(`Staff status updated to ${nextStatus}.`);
    await loadStaff();
  }

  async function handleRemove() {
    if (!removing) return;
    setSubmitting(true);
    const res = await apiFetch(`/staff/${removing.id}`, { method: 'DELETE' });
    setSubmitting(false);
    if (!res.success) {
      setError(res.error?.message || 'Failed to remove staff');
      return;
    }
    setSuccess('Staff member removed.');
    setRemoving(null);
    await loadStaff();
  }

  const columns: DataTableColumn<StaffMember>[] = [
    {
      key: 'name',
      header: 'Member',
      render: (s) => {
        const display = s.email ? s.email.split('@')[0] : s.mobile || 'Staff Member';
        return (
          <div className="flex items-center gap-2.5">
            <Avatar name={display} size="sm" />
            <div className="min-w-0">
              <span className="font-semibold text-ink block truncate">{display}</span>
              {s.mobile && <span className="text-[11px] text-ink-muted">{s.mobile}</span>}
            </div>
          </div>
        );
      },
    },
    {
      key: 'role',
      header: 'Role',
      render: (s) => {
        const code = s.roleCode || s.role || 'PG_STAFF';
        return (
          <Badge variant={code === 'PG_OWNER' ? 'info' : code === 'PG_MANAGER' ? 'brand' : 'neutral'}>
            {code.replace('PG_', '')}
          </Badge>
        );
      },
    },
    {
      key: 'email',
      header: 'Email',
      render: (s) => <span className="text-xs text-ink-muted">{s.email || '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => {
        const st = (s.status || s.userStatus || 'ACTIVE').toUpperCase();
        return (
          <Badge variant={st === 'ACTIVE' ? 'success' : 'warning'}>
            {st}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right whitespace-nowrap',
      render: (s) => {
        const code = s.roleCode || s.role || 'PG_STAFF';
        if (code === 'PG_OWNER') {
          return <span className="text-[11px] text-ink-light">Owner</span>;
        }
        const st = (s.status || s.userStatus || 'ACTIVE').toUpperCase();
        return (
          <div className="inline-flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={() => void handleToggleStatus(s)}>
              {st === 'ACTIVE' ? 'Suspend' : 'Activate'}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setRemoving(s)}
              aria-label={`Remove ${s.email || s.mobile || 'staff'}`}
            >
              <Trash2 className="w-4 h-4 text-status-overdue" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Management"
        subtitle="Manage your PG managers, wardens, and team access."
        actions={
          <Button leftIcon={<UserPlus className="w-4 h-4" />} onClick={() => setInviteOpen(true)}>
            Invite Staff
          </Button>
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
        {loading ? (
          <div className="p-5">
            <LoadingState label="Loading staff..." />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={items}
            keyExtractor={(s) => s.id}
            emptyState={
              <div className="p-6">
                <EmptyState
                  icon={<UserCog className="w-5 h-5" />}
                  title="No staff members yet"
                  description="Invite PG managers or staff to delegate daily operations."
                  action={
                    <Button leftIcon={<UserPlus className="w-4 h-4" />} onClick={() => setInviteOpen(true)}>
                      Invite Staff
                    </Button>
                  }
                />
              </div>
            }
          />
        )}
      </Card>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Staff Member"
        subtitle="Create or link a manager or staff account for your PG."
      >
        <form onSubmit={handleInvite} className="space-y-4">
          <Input
            label="Mobile Number"
            required
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="+91 9876543210"
          />
          <Input
            label="Email Address (Optional)"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="manager@example.com"
          />
          <Input
            label="Temporary Password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
          />
          <Select
            label="Role"
            value={roleCode}
            onChange={(e) => setRoleCode(e.target.value as 'PG_MANAGER' | 'PG_STAFF')}
          >
            {STAFF_ROLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Invite Staff
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={handleRemove}
        loading={submitting}
        title="Remove Staff Member"
        description={`Remove ${removing?.email || removing?.mobile || 'this member'} from your PG team?`}
        confirmLabel="Remove"
      />
    </div>
  );
}
