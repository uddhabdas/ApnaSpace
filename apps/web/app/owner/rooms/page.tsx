'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Bed, Plus, Building2, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { RoomCard, type RoomCardData } from '@/components/owner/RoomCard';

type PropertyOption = {
  id: string;
  name: string;
  displayName?: string | null;
};

export default function RoomsBedsPage() {
  const [rooms, setRooms] = useState<RoomCardData[]>([]);
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProperty, setSelectedProperty] = useState('ALL');
  const [selectedFloor, setSelectedFloor] = useState('ALL');
  const [selectedType, setSelectedType] = useState('ALL');

  // Modals
  const [isAddRoomOpen, setIsAddRoomOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomCardData | null>(null);
  const [deletingRoom, setDeletingRoom] = useState<RoomCardData | null>(null);
  const [addingBedRoom, setAddingBedRoom] = useState<RoomCardData | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Forms
  const [newRoom, setNewRoom] = useState({
    number: '',
    roomKind: 'DOUBLE',
    floorNumber: '1',
    capacity: '2',
    monthlyRent: '8500',
  });
  const [newBedLabel, setNewBedLabel] = useState('');
  const [newBedStatus, setNewBedStatus] = useState('AVAILABLE');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [roomsRes, propsRes] = await Promise.all([
        apiFetch<any[]>('/rooms'),
        apiFetch<PropertyOption[]>('/properties?limit=50'),
      ]);

      if (propsRes.success && Array.isArray(propsRes.data)) {
        setProperties(propsRes.data);
      }

      if (roomsRes.success && Array.isArray(roomsRes.data)) {
        const mapped: RoomCardData[] = roomsRes.data.map((r) => ({
          id: r.id,
          number: r.number || r.roomNumber || '—',
          roomKind: r.roomKind || 'DOUBLE',
          floorNumber: r.floor?.number ?? r.floorNumber ?? 1,
          propertyName: r.floor?.building?.property?.name || r.propertyName,
          capacity: r.capacity || 1,
          monthlyRentPaise: r.monthlyRentPaise || 0,
          status: r.status || 'ACTIVE',
          beds: (r.beds || []).map((b: any) => ({
            id: b.id,
            label: b.label || b.bedNumber || 'B1',
            status: b.status || 'AVAILABLE',
          })),
        }));
        setRooms(mapped);
      } else {
        setError(roomsRes.error?.message || 'Failed to load rooms');
      }
    } catch {
      setError('Unable to reach API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const floors = useMemo(() => {
    const set = new Set<number>();
    rooms.forEach((r) => set.add(r.floorNumber));
    return Array.from(set).sort((a, b) => a - b);
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        r.number.toLowerCase().includes(q) ||
        (r.propertyName && r.propertyName.toLowerCase().includes(q));
      const matchesProp =
        selectedProperty === 'ALL' || r.propertyName === selectedProperty;
      const matchesFloor =
        selectedFloor === 'ALL' || String(r.floorNumber) === selectedFloor;
      const matchesType =
        selectedType === 'ALL' || r.roomKind.toUpperCase() === selectedType;
      return matchesSearch && matchesProp && matchesFloor && matchesType;
    });
  }, [rooms, searchQuery, selectedProperty, selectedFloor, selectedType]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<any>('/rooms', {
        method: 'POST',
        body: JSON.stringify({
          number: newRoom.number,
          roomKind: newRoom.roomKind,
          capacity: Number(newRoom.capacity),
          monthlyRentPaise: Number(newRoom.monthlyRent) * 100,
        }),
      });
      if (!res.success) {
        setError(res.error?.message || 'Failed to create room');
      } else {
        setToast(`Room ${newRoom.number} created.`);
        setIsAddRoomOpen(false);
        setNewRoom({ number: '', roomKind: 'DOUBLE', floorNumber: '1', capacity: '2', monthlyRent: '8500' });
        await loadData();
      }
    } catch {
      setError('Failed to create room.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<any>(`/rooms/${editingRoom.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          number: editingRoom.number,
          roomKind: editingRoom.roomKind,
          capacity: Number(editingRoom.capacity),
          monthlyRentPaise: Number(editingRoom.monthlyRentPaise),
          status: editingRoom.status,
        }),
      });
      if (!res.success) {
        setError(res.error?.message || 'Failed to update room');
      } else {
        setToast(`Room ${editingRoom.number} updated.`);
        setEditingRoom(null);
        await loadData();
      }
    } catch {
      setError('Failed to update room.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRoom = async () => {
    if (!deletingRoom) return;
    setSubmitting(true);
    try {
      const res = await apiFetch(`/rooms/${deletingRoom.id}`, { method: 'DELETE' });
      if (!res.success) {
        setError(res.error?.message || 'Failed to delete room');
      } else {
        setToast(`Room ${deletingRoom.number} deleted.`);
        setDeletingRoom(null);
        await loadData();
      }
    } catch {
      setError('Failed to delete room.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddBed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingBedRoom) return;
    setSubmitting(true);
    try {
      const label = newBedLabel.trim() || `${addingBedRoom.number}-${addingBedRoom.beds.length + 1}`;
      const res = await apiFetch(`/rooms/${addingBedRoom.id}/beds`, {
        method: 'POST',
        body: JSON.stringify({
          label,
          bedNumber: label,
          status: newBedStatus,
        }),
      });
      if (!res.success) {
        setError(res.error?.message || 'Failed to add bed');
      } else {
        setToast(`Bed ${label} added to Room ${addingBedRoom.number}.`);
        setAddingBedRoom(null);
        setNewBedLabel('');
        await loadData();
      }
    } catch {
      setError('Failed to add bed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rooms & Beds"
        subtitle="Manage room inventory, bed slots, and monthly rent rates."
        actions={
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setIsAddRoomOpen(true)}>
            Add Room
          </Button>
        }
      />

      {toast && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Bar */}
      <Card padding="sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search room number..."
          />
          <Select
            aria-label="Filter by property"
            value={selectedProperty}
            onChange={(e) => setSelectedProperty(e.target.value)}
          >
            <option value="ALL">All Properties</option>
            {properties.map((p) => (
              <option key={p.id} value={p.name}>
                {p.displayName || p.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by floor"
            value={selectedFloor}
            onChange={(e) => setSelectedFloor(e.target.value)}
          >
            <option value="ALL">All Floors</option>
            {floors.map((f) => (
              <option key={f} value={String(f)}>
                Floor {f}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by room type"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            <option value="ALL">All Room Types</option>
            <option value="SINGLE">Single</option>
            <option value="DOUBLE">Double</option>
            <option value="TRIPLE">Triple</option>
          </Select>
        </div>
      </Card>

      {loading ? (
        <LoadingState label="Loading rooms..." />
      ) : filteredRooms.length === 0 ? (
        <EmptyState
          icon={<Bed className="w-5 h-5" />}
          title="No rooms found"
          description="Add a room to start configuring beds and allocating residents."
          action={
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setIsAddRoomOpen(true)}>
              Add Room
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredRooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              onEdit={setEditingRoom}
              onDelete={setDeletingRoom}
              onAddBed={setAddingBedRoom}
            />
          ))}
        </div>
      )}

      {/* Add Room Modal */}
      <Modal
        open={isAddRoomOpen}
        onClose={() => setIsAddRoomOpen(false)}
        title="Add New Room"
        subtitle="Create a room in your property."
      >
        <form onSubmit={handleCreateRoom} className="space-y-4">
          <Input
            label="Room Number"
            required
            value={newRoom.number}
            onChange={(e) => setNewRoom({ ...newRoom, number: e.target.value })}
            placeholder="e.g. 101"
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Room Type"
              value={newRoom.roomKind}
              onChange={(e) => setNewRoom({ ...newRoom, roomKind: e.target.value })}
            >
              <option value="SINGLE">Single</option>
              <option value="DOUBLE">Double</option>
              <option value="TRIPLE">Triple</option>
            </Select>
            <Input
              label="Bed Capacity"
              type="number"
              min={1}
              required
              value={newRoom.capacity}
              onChange={(e) => setNewRoom({ ...newRoom, capacity: e.target.value })}
            />
          </div>
          <Input
            label="Monthly Rent per Bed (₹)"
            type="number"
            min={0}
            required
            value={newRoom.monthlyRent}
            onChange={(e) => setNewRoom({ ...newRoom, monthlyRent: e.target.value })}
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setIsAddRoomOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Create Room
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Room Modal */}
      <Modal
        open={Boolean(editingRoom)}
        onClose={() => setEditingRoom(null)}
        title={editingRoom ? `Edit Room ${editingRoom.number}` : 'Edit Room'}
      >
        {editingRoom && (
          <form onSubmit={handleEditRoom} className="space-y-4">
            <Input
              label="Room Number"
              required
              value={editingRoom.number}
              onChange={(e) => setEditingRoom({ ...editingRoom, number: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Room Type"
                value={editingRoom.roomKind}
                onChange={(e) => setEditingRoom({ ...editingRoom, roomKind: e.target.value })}
              >
                <option value="SINGLE">Single</option>
                <option value="DOUBLE">Double</option>
                <option value="TRIPLE">Triple</option>
              </Select>
              <Select
                label="Status"
                value={editingRoom.status}
                onChange={(e) => setEditingRoom({ ...editingRoom, status: e.target.value })}
              >
                <option value="ACTIVE">Active</option>
                <option value="MAINTENANCE">Maintenance</option>
              </Select>
            </div>
            <Input
              label="Monthly Rent per Bed (₹)"
              type="number"
              min={0}
              required
              value={Math.round(editingRoom.monthlyRentPaise / 100)}
              onChange={(e) =>
                setEditingRoom({
                  ...editingRoom,
                  monthlyRentPaise: Number(e.target.value) * 100,
                })
              }
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <Button variant="outline" onClick={() => setEditingRoom(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add Bed Modal */}
      <Modal
        open={Boolean(addingBedRoom)}
        onClose={() => setAddingBedRoom(null)}
        title={addingBedRoom ? `Add Bed to Room ${addingBedRoom.number}` : 'Add Bed'}
      >
        <form onSubmit={handleAddBed} className="space-y-4">
          <Input
            label="Bed Label"
            value={newBedLabel}
            onChange={(e) => setNewBedLabel(e.target.value)}
            placeholder={addingBedRoom ? `${addingBedRoom.number}-${addingBedRoom.beds.length + 1}` : 'B1'}
          />
          <Select
            label="Initial Status"
            value={newBedStatus}
            onChange={(e) => setNewBedStatus(e.target.value)}
          >
            <option value="AVAILABLE">Available</option>
            <option value="MAINTENANCE">Maintenance</option>
          </Select>
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setAddingBedRoom(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Add Bed
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Room Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingRoom)}
        onClose={() => setDeletingRoom(null)}
        onConfirm={handleDeleteRoom}
        loading={submitting}
        title="Delete Room"
        description={`Are you sure you want to delete Room ${deletingRoom?.number}? This action cannot be undone.`}
        confirmLabel="Delete Room"
      />
    </div>
  );
}
