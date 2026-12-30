'use client';

import Link from 'next/link';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { Building2, Plus, LayoutGrid, List, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { PropertyCard, type PropertyCardItem } from '@/components/owner/PropertyCard';

export default function PropertiesPage() {
  const [items, setItems] = useState<PropertyCardItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Create Modal
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState(false);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('apnaspace_access_token') || undefined
        : undefined;

    if (!token) {
      setItems([]);
      setLoading(false);
      return;
    }

    try {
      const res = await apiFetch<PropertyCardItem[]>('/properties?limit=50', {
        token,
        redirectOn401: false,
      });
      if (!res.success) {
        setError(res.error?.message ?? 'Failed to load properties');
        return;
      }
      setItems(Array.isArray(res.data) ? res.data : []);
      setError(null);
    } catch {
      setError('Unable to load properties from API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProperties();
    const handleAuth = () => void loadProperties();
    window.addEventListener('apnaspace_auth_change', handleAuth);
    return () => window.removeEventListener('apnaspace_auth_change', handleAuth);
  }, [loadProperties]);

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    setCreateSuccess(false);

    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('apnaspace_access_token') || undefined
        : undefined;

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    try {
      const res = await apiFetch<PropertyCardItem>('/properties', {
        method: 'POST',
        token,
        body: JSON.stringify({
          name,
          displayName: name,
          slug: slug || `branch-${Date.now()}`,
          city: city || 'Bengaluru',
          address: address || 'Main Road',
        }),
        redirectOn401: false,
      });

      if (res.success && res.data) {
        setCreateSuccess(true);
        setName('');
        setCity('');
        setAddress('');
        setTimeout(() => {
          setShowModal(false);
          setCreateSuccess(false);
          void loadProperties();
        }, 700);
      } else {
        setCreateError(res.error?.message || 'Failed to create property');
      }
    } catch (err: any) {
      setCreateError(err.message || 'API unreachable');
    } finally {
      setCreating(false);
    }
  };

  const cities = useMemo(() => {
    const set = new Set<string>();
    items.forEach((p) => {
      if (p.city) set.add(p.city);
    });
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((p) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.city && p.city.toLowerCase().includes(q)) ||
        (p.address && p.address.toLowerCase().includes(q));
      const matchesCity = selectedCity === 'ALL' || p.city === selectedCity;
      const matchesStatus =
        selectedStatus === 'ALL' || (p.status || 'ACTIVE').toUpperCase() === selectedStatus;
      return matchesSearch && matchesCity && matchesStatus;
    });
  }, [items, searchQuery, selectedCity, selectedStatus]);

  const columns: DataTableColumn<PropertyCardItem>[] = [
    {
      key: 'name',
      header: 'Property',
      render: (p) => (
        <div>
          <p className="font-semibold text-ink">{p.displayName || p.name}</p>
          <p className="text-[11px] text-ink-muted">{p.city || '—'}</p>
        </div>
      ),
    },
    {
      key: 'rooms',
      header: 'Rooms',
      render: (p) => <span className="font-medium">{p.roomCount || 0}</span>,
    },
    {
      key: 'beds',
      header: 'Beds',
      render: (p) => (
        <span>
          <strong className="text-ink">{p.occupiedBedCount || 0}</strong> / {p.bedCount || 0}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => (
        <Badge variant={(p.status || 'ACTIVE').toUpperCase() === 'ACTIVE' ? 'success' : 'warning'}>
          {p.status || 'Active'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (p) => (
        <div className="inline-flex items-center gap-2">
          <Link href={`/owner/properties/${p.id}`}>
            <Button variant="outline" size="sm">
              View Details
            </Button>
          </Link>
          <Link href={`/owner/rooms?propertyId=${p.id}`}>
            <Button variant="secondary" size="sm">
              Manage Rooms
            </Button>
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Properties"
        subtitle="Manage your PG properties, rooms, and bed capacities."
        actions={
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setShowModal(true)}>
            Add Property
          </Button>
        }
      />

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Bar */}
      <Card padding="sm">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search by property name, city, or address..."
            />
          </div>
          <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
            <div className="sm:w-36">
              <Select
                aria-label="Filter by status"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="ALL">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="INACTIVE">Inactive</option>
              </Select>
            </div>
            <div className="sm:w-36">
              <Select
                aria-label="Filter by city"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
              >
                <option value="ALL">All Cities</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div className="hidden sm:flex items-center rounded-xl border border-surface-border p-0.5 bg-surface">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'grid' ? 'bg-white text-brand shadow-subtle' : 'text-ink-muted'
                }`}
                aria-label="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'table' ? 'bg-white text-brand shadow-subtle' : 'text-ink-muted'
                }`}
                aria-label="Table view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </Card>

      {loading ? (
        <LoadingState label="Loading properties..." />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-5 h-5" />}
          title="No properties found"
          description="Add your first PG property or adjust your search filters."
          action={
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setShowModal(true)}>
              Add Property
            </Button>
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <DataTable
            columns={columns}
            data={filteredItems}
            keyExtractor={(p) => p.id}
          />
        </Card>
      )}

      {/* Add Property Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Add New Property"
        subtitle="Create a new PG branch in your portfolio."
      >
        <form onSubmit={handleCreateProperty} className="space-y-4">
          {createError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {createError}
            </div>
          )}
          {createSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Property created successfully!</span>
            </div>
          )}
          <Input
            label="Property Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Sunrise PG Indiranagar"
          />
          <Input
            label="City"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Bengaluru"
          />
          <Input
            label="Street Address"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="e.g. 100 Feet Road, Indiranagar"
          />
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Create Property
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
