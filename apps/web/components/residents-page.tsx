'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, useMemo } from 'react';
import { Plus, Bed, CheckCircle2, AlertCircle, Eye } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { FileUploadInput } from '@/components/ui/FileUploadInput';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';

type ResidentRow = {
  id: string;
  mobile: string;
  lifecycleStatus: string;
  expectedCheckIn: string | null;
  fullName: string | null;
  propertyName: string | null;
  roomNumber: string | null;
  bedLabel: string | null;
};

type BedOption = {
  id: string;
  label: string;
  room?: { number: string };
};

const ID_TYPE_CONFIG = {
  AADHAAR: {
    label: 'Aadhaar Number',
    placeholder: '123456789012',
    maxLength: 12,
    sanitize: (v: string) => v.replace(/\D/g, '').slice(0, 12),
    regex: /^[0-9]{12}$/,
    errorMsg: 'Aadhaar Number must be exactly 12 digits.',
  },
  PAN: {
    label: 'PAN Number',
    placeholder: 'ABCDE1234F',
    maxLength: 10,
    sanitize: (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10),
    regex: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
    errorMsg: 'PAN Number must follow format ABCDE1234F.',
  },
  PASSPORT: {
    label: 'Passport Number',
    placeholder: 'A1234567',
    maxLength: 9,
    sanitize: (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 9),
    regex: /^[A-Z0-9]{7,9}$/,
    errorMsg: 'Passport Number must be 7–9 alphanumeric characters.',
  },
};

function statusVariant(status: string): BadgeVariant {
  switch (status) {
    case 'ACTIVE':
    case 'CHECKED_IN':
      return 'success';
    case 'BED_ALLOCATED':
    case 'READY_FOR_CHECKIN':
      return 'info';
    case 'INVITED':
    case 'PAYMENT_PENDING':
    case 'AGREEMENT_PENDING':
      return 'warning';
    case 'CHECKOUT_REQUESTED':
      return 'notice';
    default:
      return 'neutral';
  }
}

export function ResidentsPage({ basePath }: { basePath: '/owner' | '/manager' }) {
  const [items, setItems] = useState<ResidentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [propertyFilter, setPropertyFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const limit = 10;

  // Invite Modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER'>('MALE');
  const [idType, setIdType] = useState<'AADHAAR' | 'PAN' | 'PASSPORT'>('AADHAAR');
  const [idNumber, setIdNumber] = useState('');
  const [documentStorageKey, setDocumentStorageKey] = useState('');
  const [expectedCheckIn, setExpectedCheckIn] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSubmittingInvite, setIsSubmittingInvite] = useState(false);

  // Allocate Bed Modal
  const [allocateFor, setAllocateFor] = useState<ResidentRow | null>(null);
  const [beds, setBeds] = useState<BedOption[]>([]);
  const [bedId, setBedId] = useState('');
  const [allocateError, setAllocateError] = useState<string | null>(null);
  const [isAllocating, setIsAllocating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ limit: '100' });
      const res = await apiFetch<ResidentRow[]>(`/residents?${params}`);
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load residents');
      } else {
        setItems(Array.isArray(res.data) ? res.data : []);
      }
    } catch {
      setError('Unable to reach API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const properties = useMemo(() => {
    const set = new Set<string>();
    items.forEach((r) => {
      if (r.propertyName) set.add(r.propertyName);
    });
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((r) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        (r.fullName && r.fullName.toLowerCase().includes(q)) ||
        r.mobile.toLowerCase().includes(q) ||
        (r.roomNumber && r.roomNumber.toLowerCase().includes(q));
      const matchesStatus = statusFilter === 'ALL' || r.lifecycleStatus === statusFilter;
      const matchesProp = propertyFilter === 'ALL' || r.propertyName === propertyFilter;
      return matchesSearch && matchesStatus && matchesProp;
    });
  }, [items, searchQuery, statusFilter, propertyFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const paginated = useMemo(() => {
    const start = (page - 1) * limit;
    return filtered.slice(start, start + limit);
  }, [filtered, page]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, propertyFilter]);

  async function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cfg = ID_TYPE_CONFIG[idType];
    if (!cfg.regex.test(idNumber.trim())) {
      setModalError(cfg.errorMsg);
      return;
    }
    setIsSubmittingInvite(true);
    setModalError(null);

    const normalizePhone = (raw: string) => {
      let clean = raw.trim();
      if (!clean.startsWith('+')) {
        if (clean.length === 10) clean = `+91${clean}`;
        else if (clean.length === 12 && clean.startsWith('91')) clean = `+${clean}`;
      }
      return clean;
    };

    const cleanMobile = normalizePhone(mobile);

    const res = await apiFetch<ResidentRow>('/residents', {
      method: 'POST',
      body: JSON.stringify({
        mobile: cleanMobile,
        fullName: fullName.trim(),
        ...(inviteEmail.trim() ? { email: inviteEmail.trim() } : {}),
        gender,
        idType,
        idNumber: idNumber.trim(),
        ...(documentStorageKey ? { documentStorageKey } : {}),
        ...(expectedCheckIn ? { expectedCheckIn } : {}),
      }),
    });

    setIsSubmittingInvite(false);
    if (!res.success) {
      setModalError(res.error?.message ?? 'Invite failed.');
      return;
    }

    setSuccessMsg(`Resident invite sent to ${fullName.trim()} (${cleanMobile}).`);
    setInviteOpen(false);
    setFullName('');
    setMobile('');
    setInviteEmail('');
    setIdNumber('');
    setDocumentStorageKey('');
    setExpectedCheckIn('');
    await load();
  }

  async function openAllocate(row: ResidentRow) {
    setAllocateFor(row);
    setBedId('');
    setAllocateError(null);
    const res = await apiFetch<BedOption[]>('/beds/available?limit=50');
    if (res.success && Array.isArray(res.data)) setBeds(res.data);
  }

  async function submitAllocate() {
    if (!allocateFor || !bedId) return;
    setIsAllocating(true);
    setAllocateError(null);
    const res = await apiFetch(`/residents/${allocateFor.id}/allocate-bed`, {
      method: 'POST',
      body: JSON.stringify({ bedId }),
    });
    setIsAllocating(false);
    if (!res.success) {
      setAllocateError(res.error?.message ?? 'Allocation failed.');
      return;
    }
    setSuccessMsg(`Bed allocated for ${allocateFor.fullName || allocateFor.mobile}.`);
    setAllocateFor(null);
    await load();
  }

  const columns: DataTableColumn<ResidentRow>[] = [
    {
      key: 'resident',
      header: 'Resident',
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={r.fullName || r.mobile} size="sm" />
          <div className="min-w-0">
            <Link
              href={`${basePath}/residents/${r.id}`}
              className="font-semibold text-[#0F172A] hover:text-[#0064F6] truncate block"
            >
              {r.fullName || 'Unnamed Resident'}
            </Link>
          </div>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (r) => <span className="text-xs text-[#64748B] whitespace-nowrap">{r.mobile}</span>,
    },
    {
      key: 'propertyRoom',
      header: 'Property / Room',
      render: (r) => (
        <span className="text-xs text-[#0F172A] whitespace-nowrap">
          {r.propertyName || '—'}
          {r.roomNumber ? ` / R${r.roomNumber}` : ''}
          {r.bedLabel ? ` (${r.bedLabel})` : ''}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge variant={statusVariant(r.lifecycleStatus)}>
          {r.lifecycleStatus.replace(/_/g, ' ')}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right whitespace-nowrap',
      render: (r) => (
        <div className="inline-flex items-center gap-1.5">
          {!r.bedLabel && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Bed className="w-3.5 h-3.5" />}
              onClick={() => void openAllocate(r)}
            >
              Allocate Bed
            </Button>
          )}
          <Link href={`${basePath}/residents/${r.id}`}>
            <Button variant="outline" size="sm" leftIcon={<Eye className="w-3.5 h-3.5" />}>
              View
            </Button>
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Residents"
        subtitle="Manage all residents, KYC onboarding, and bed allocations."
        actions={
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setInviteOpen(true)}>
            Add Resident
          </Button>
        }
      />

      {successMsg && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Card padding="none" className="overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search residents by name, mobile, or room..."
            />
          </div>
          <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
            <div className="sm:w-44">
              <Select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="BED_ALLOCATED">Bed Allocated</option>
                <option value="READY_FOR_CHECKIN">Ready for Check-in</option>
                <option value="INVITED">Invited</option>
                <option value="CHECKOUT_REQUESTED">Checkout Requested</option>
              </Select>
            </div>
            <div className="sm:w-44">
              <Select
                aria-label="Filter by property"
                value={propertyFilter}
                onChange={(e) => setPropertyFilter(e.target.value)}
              >
                <option value="ALL">All Properties</option>
                {properties.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-5">
            <LoadingState label="Loading residents..." />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={paginated}
            keyExtractor={(r) => r.id}
            pagination={{
              page,
              totalPages,
              total: filtered.length,
              limit,
              onPageChange: setPage,
            }}
            emptyState={
              <div className="p-6">
                <EmptyState
                  title="No residents found"
                  description="Invite a resident or adjust your search and status filters."
                  action={
                    <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setInviteOpen(true)}>
                      Add Resident
                    </Button>
                  }
                />
              </div>
            }
          />
        )}
      </Card>

      {/* Add Resident Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Add / Invite Resident"
        subtitle="Send an onboarding invite and capture initial KYC details."
        size="lg"
      >
        <form onSubmit={handleInviteSubmit} className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {modalError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Full Name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Priya Verma"
            />
            <Input
              label="Mobile Number"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="+91 9876543210"
            />
            <Input
              label="Email (Optional)"
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="priya@example.com"
            />
            <Select
              label="Gender"
              value={gender}
              onChange={(e) => setGender(e.target.value as 'MALE' | 'FEMALE' | 'OTHER')}
            >
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </Select>
            <Select
              label="ID Type"
              value={idType}
              onChange={(e) => {
                setIdType(e.target.value as 'AADHAAR' | 'PAN' | 'PASSPORT');
                setIdNumber('');
              }}
            >
              <option value="AADHAAR">Aadhaar</option>
              <option value="PAN">PAN</option>
              <option value="PASSPORT">Passport</option>
            </Select>
            <Input
              label={ID_TYPE_CONFIG[idType].label}
              required
              value={idNumber}
              maxLength={ID_TYPE_CONFIG[idType].maxLength}
              onChange={(e) => setIdNumber(ID_TYPE_CONFIG[idType].sanitize(e.target.value))}
              placeholder={ID_TYPE_CONFIG[idType].placeholder}
            />
            <Input
              label="Expected Check-in Date"
              type="date"
              value={expectedCheckIn}
              onChange={(e) => setExpectedCheckIn(e.target.value)}
            />
          </div>
          <FileUploadInput
            folder="kyc"
            label="ID Document Upload (Optional)"
            value={documentStorageKey}
            onUploaded={(_, key) => setDocumentStorageKey(key)}
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmittingInvite}>
              Send Invite
            </Button>
          </div>
        </form>
      </Modal>

      {/* Allocate Bed Modal */}
      <Modal
        open={Boolean(allocateFor)}
        onClose={() => setAllocateFor(null)}
        title="Allocate Bed"
        subtitle={allocateFor ? `Assign an available bed to ${allocateFor.fullName || allocateFor.mobile}` : ''}
      >
        <div className="space-y-4">
          {allocateError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {allocateError}
            </div>
          )}
          <Select
            label="Available Beds"
            value={bedId}
            onChange={(e) => setBedId(e.target.value)}
          >
            <option value="">Select an available bed...</option>
            {beds.map((b) => (
              <option key={b.id} value={b.id}>
                Room {b.room?.number || '—'} • Bed {b.label}
              </option>
            ))}
          </Select>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setAllocateFor(null)}>
              Cancel
            </Button>
            <Button disabled={!bedId} loading={isAllocating} onClick={submitAllocate}>
              Confirm Allocation
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
