'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Building2,
  Home,
  Bed,
  Users,
  DoorOpen,
  Wrench,
  Plus,
  ExternalLink,
  Search,
  Filter,
  MoreHorizontal,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  X,
  Upload,
  CheckCircle2,
  AlertCircle,
  Eye,
  Edit,
  Clock,
  Sparkles,
  Phone,
  Mail,
  Calendar,
  Check,
  ArrowRight,
  Trash2,
  Archive,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  Layers,
  Loader2,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type RoomItem = {
  id: string;
  roomNumber: string;
  roomType: 'Single' | 'Double' | 'Triple';
  floor: number;
  totalBeds: number;
  occupiedBeds: number;
  vacantBeds: number;
  rentPerBed: number;
  status: 'Occupied' | 'Partially' | 'Vacant' | 'Maintenance';
  image: string;
  description?: string;
  beds?: BedItem[];
};

type BedItem = {
  id: string;
  bedNumber: string;
  bedType: string;
  rent: number;
  status: 'Occupied' | 'Vacant' | 'Maintenance';
  resident?: {
    name: string;
    phone: string;
    email: string;
    moveInDate: string;
    expectedMoveOut: string;
    avatar?: string;
  };
  amenities: string[];
};

function computeRoomStatus(occupied: number, total: number): 'Occupied' | 'Partially' | 'Vacant' {
  if (occupied >= total && total > 0) return 'Occupied';
  if (occupied > 0) return 'Partially';
  return 'Vacant';
}

const INITIAL_ROOMS: RoomItem[] = [
  {
    id: 'room-101',
    roomNumber: '101',
    roomType: 'Single',
    floor: 1,
    totalBeds: 1,
    occupiedBeds: 1,
    vacantBeds: 0,
    rentPerBed: 8500,
    status: 'Occupied',
    image: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=400&q=80',
    description: 'Cozy single room with high-speed Wi-Fi and attached balcony.',
    beds: [
      {
        id: 'bed-101-1',
        bedNumber: '101-1',
        bedType: 'Regular Bed',
        rent: 8500,
        status: 'Occupied',
        resident: {
          name: 'Karan Mehra',
          phone: '+91 98112 34567',
          email: 'karan.m@example.com',
          moveInDate: '01 Aug 2026',
          expectedMoveOut: '31 Jul 2027',
        },
        amenities: ['AC', 'Attached Bathroom', 'Study Table', 'Wardrobe'],
      },
    ],
  },
  {
    id: 'room-102',
    roomNumber: '102',
    roomType: 'Double',
    floor: 1,
    totalBeds: 2,
    occupiedBeds: 2,
    vacantBeds: 0,
    rentPerBed: 6500,
    status: 'Occupied',
    image: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=400&q=80',
    description: 'Spacious twin sharing room with ergonomic study stations.',
    beds: [
      {
        id: 'bed-102-1',
        bedNumber: '102-1',
        bedType: 'Regular Bed',
        rent: 6500,
        status: 'Occupied',
        resident: {
          name: 'Aditya Gupta',
          phone: '+91 98450 11223',
          email: 'aditya.g@example.com',
          moveInDate: '15 Sep 2026',
          expectedMoveOut: '15 Sep 2027',
        },
        amenities: ['AC', 'Attached Bathroom', 'Study Table', 'Window'],
      },
      {
        id: 'bed-102-2',
        bedNumber: '102-2',
        bedType: 'Regular Bed',
        rent: 6500,
        status: 'Occupied',
        resident: {
          name: 'Nikhil Roy',
          phone: '+91 98200 44556',
          email: 'nikhil.roy@example.com',
          moveInDate: '01 Oct 2026',
          expectedMoveOut: '01 Oct 2027',
        },
        amenities: ['AC', 'Attached Bathroom', 'Wardrobe'],
      },
    ],
  },
  {
    id: 'room-103',
    roomNumber: '103',
    roomType: 'Triple',
    floor: 1,
    totalBeds: 3,
    occupiedBeds: 1,
    vacantBeds: 2,
    rentPerBed: 5500,
    status: 'Partially',
    image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=400&q=80',
    description: 'Spacious triple sharing room with AC and attached bathroom.',
    beds: [
      {
        id: 'bed-103-1',
        bedNumber: '103-1',
        bedType: 'Regular Bed',
        rent: 5500,
        status: 'Occupied',
        resident: {
          name: 'Rohit Singh',
          phone: '+91 98765 43210',
          email: 'rohit@example.com',
          moveInDate: '10 Oct 2026',
          expectedMoveOut: '10 Oct 2027',
        },
        amenities: ['AC', 'Attached Bathroom', 'Window', 'Study Table'],
      },
      {
        id: 'bed-103-2',
        bedNumber: '103-2',
        bedType: 'Regular Bed',
        rent: 5500,
        status: 'Vacant',
        amenities: ['AC', 'Attached Bathroom', 'Wardrobe'],
      },
      {
        id: 'bed-103-3',
        bedNumber: '103-3',
        bedType: 'Regular Bed',
        rent: 5500,
        status: 'Vacant',
        amenities: ['AC', 'Attached Bathroom', 'Extra Storage'],
      },
    ],
  },
  {
    id: 'room-104',
    roomNumber: '104',
    roomType: 'Single',
    floor: 1,
    totalBeds: 1,
    occupiedBeds: 0,
    vacantBeds: 1,
    rentPerBed: 9000,
    status: 'Vacant',
    image: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=400&q=80',
    description: 'Executive single suite with premium mattress and private workspace.',
    beds: [
      {
        id: 'bed-104-1',
        bedNumber: '104-1',
        bedType: 'Regular Bed',
        rent: 9000,
        status: 'Vacant',
        amenities: ['AC', 'Attached Bathroom', 'Window', 'Study Table', 'Wardrobe'],
      },
    ],
  },
  {
    id: 'room-201',
    roomNumber: '201',
    roomType: 'Double',
    floor: 2,
    totalBeds: 2,
    occupiedBeds: 2,
    vacantBeds: 0,
    rentPerBed: 6500,
    status: 'Occupied',
    image: 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef0?auto=format&fit=crop&w=400&q=80',
    description: 'Comfortable 2nd-floor double room facing inner garden.',
  },
  {
    id: 'room-202',
    roomNumber: '202',
    roomType: 'Triple',
    floor: 2,
    totalBeds: 3,
    occupiedBeds: 3,
    vacantBeds: 0,
    rentPerBed: 5500,
    status: 'Occupied',
    image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=400&q=80',
    description: 'Well-ventilated triple room with personal lockers.',
  },
  {
    id: 'room-203',
    roomNumber: '203',
    roomType: 'Double',
    floor: 2,
    totalBeds: 2,
    occupiedBeds: 1,
    vacantBeds: 1,
    rentPerBed: 6500,
    status: 'Partially',
    image: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=400&q=80',
    description: 'Quiet room with corner window and study desk.',
  },
  {
    id: 'room-301',
    roomNumber: '301',
    roomType: 'Single',
    floor: 3,
    totalBeds: 1,
    occupiedBeds: 0,
    vacantBeds: 1,
    rentPerBed: 9000,
    status: 'Vacant',
    image: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=400&q=80',
    description: 'Top-floor quiet single room with private terrace access.',
  },
  {
    id: 'room-302',
    roomNumber: '302',
    roomType: 'Double',
    floor: 3,
    totalBeds: 2,
    occupiedBeds: 2,
    vacantBeds: 0,
    rentPerBed: 6500,
    status: 'Occupied',
    image: 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef0?auto=format&fit=crop&w=400&q=80',
    description: 'Bright double room with double-glazed acoustic windows.',
  },
  {
    id: 'room-303',
    roomNumber: '303',
    roomType: 'Triple',
    floor: 3,
    totalBeds: 3,
    occupiedBeds: 2,
    vacantBeds: 1,
    rentPerBed: 5500,
    status: 'Partially',
    image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=400&q=80',
    description: 'Triple room with attached private bath and separate geyser.',
  },
  {
    id: 'room-401',
    roomNumber: '401',
    roomType: 'Double',
    floor: 4,
    totalBeds: 2,
    occupiedBeds: 0,
    vacantBeds: 0,
    rentPerBed: 6500,
    status: 'Maintenance',
    image: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=400&q=80',
    description: 'AC unit and plumbing overhaul scheduled.',
  },
];

export default function RoomsBedsPage() {
  const [rooms, setRooms] = useState<RoomItem[]>(INITIAL_ROOMS);
  const [activeTab, setActiveTab] = useState<'all' | 'occupied' | 'vacant' | 'maintenance'>('all');
  const [floorFilter, setFloorFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [overviewMode, setOverviewMode] = useState<'floors' | 'types'>('floors');

  // Selection for bulk actions
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([]);

  // Action Menu state (only one row open at a time)
  const [actionMenuOpen, setActionMenuOpen] = useState<string | null>(null);

  // Action Modals & Drawers state
  const [isAddRoomOpen, setIsAddRoomOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomItem | null>(null);
  const [addingBedToRoom, setAddingBedToRoom] = useState<RoomItem | null>(null);
  const [selectedBedDetails, setSelectedBedDetails] = useState<BedItem | null>(null);
  const [isBulkActionOpen, setIsBulkActionOpen] = useState(false);
  const [viewingRoomMobile, setViewingRoomMobile] = useState<RoomItem | null>(null);
  const [viewingRoomDetails, setViewingRoomDetails] = useState<RoomItem | null>(null);
  const [managingBedsRoom, setManagingBedsRoom] = useState<RoomItem | null>(null);
  const [maintenanceModal, setMaintenanceModal] = useState<{ room: RoomItem; bedId?: string } | null>(null);
  const [restoreModal, setRestoreModal] = useState<{ room: RoomItem; bedId?: string } | null>(null);
  const [deleteArchiveModal, setDeleteArchiveModal] = useState<RoomItem | null>(null);

  // Status & notifications
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // Maintenance form state
  const [maintenanceForm, setMaintenanceForm] = useState({
    target: 'room',
    reason: 'AC cooling unit failure, requires technician maintenance',
    notes: 'Priority service request for room ventilation and cooling overhaul',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
  });

  // Forms state
  const [newRoomForm, setNewRoomForm] = useState({
    roomNumber: '',
    roomType: 'Double' as 'Single' | 'Double' | 'Triple',
    floor: 1,
    totalBeds: 2,
    rentPerBed: 6500,
    description: '',
  });

  const [newBedForm, setNewBedForm] = useState({
    bedNumber: '',
    bedType: 'Regular Bed',
    rent: 5500,
    status: 'Vacant' as 'Occupied' | 'Vacant' | 'Maintenance',
    amenities: ['AC', 'Attached Bathroom'],
  });

  const [bulkActionForm, setBulkActionForm] = useState({
    action: 'Mark as Maintenance',
    reason: 'AC not working, need service',
    startDate: '2026-10-15',
    endDate: '2026-10-20',
  });

  // KPI Calculations
  const stats = useMemo(() => {
    const totalRooms = rooms.length;
    let totalBeds = 0;
    let occupiedBeds = 0;
    let vacantBeds = 0;
    let maintenanceBeds = 0;

    rooms.forEach((r) => {
      totalBeds += r.totalBeds;
      if (r.status === 'Maintenance') {
        maintenanceBeds += r.totalBeds;
      } else {
        occupiedBeds += r.occupiedBeds;
        vacantBeds += r.vacantBeds;
      }
    });

    const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
    const vacantRate = totalBeds > 0 ? Math.round((vacantBeds / totalBeds) * 100) : 0;
    const maintenanceRate = totalBeds > 0 ? Math.round((maintenanceBeds / totalBeds) * 100) : 0;

    return {
      totalRooms,
      totalBeds,
      occupiedBeds,
      vacantBeds,
      maintenanceBeds,
      occupancyRate,
      vacantRate,
      maintenanceRate,
    };
  }, [rooms]);

  // Tab counts
  const tabCounts = useMemo(() => {
    const all = rooms.length;
    const occupied = rooms.filter((r) => r.status === 'Occupied' || r.status === 'Partially').length;
    const vacant = rooms.filter((r) => r.status === 'Vacant').length;
    const maintenance = rooms.filter((r) => r.status === 'Maintenance').length;
    return { all, occupied, vacant, maintenance };
  }, [rooms]);

  // Filtered rooms
  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      // Tab filter
      if (activeTab === 'occupied' && !(r.status === 'Occupied' || r.status === 'Partially')) return false;
      if (activeTab === 'vacant' && r.status !== 'Vacant') return false;
      if (activeTab === 'maintenance' && r.status !== 'Maintenance') return false;

      // Floor filter
      if (floorFilter !== 'All' && r.floor.toString() !== floorFilter) return false;

      // Type filter
      if (typeFilter !== 'All' && r.roomType !== typeFilter) return false;

      // Status dropdown filter
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNo = r.roomNumber.toLowerCase().includes(q);
        const matchType = r.roomType.toLowerCase().includes(q);
        if (!matchNo && !matchType) return false;
      }

      return true;
    });
  }, [rooms, activeTab, floorFilter, typeFilter, statusFilter, searchQuery]);

  // Checkbox handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedRoomIds(filteredRooms.map((r) => r.id));
    } else {
      setSelectedRoomIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedRoomIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // Add Room Submit
  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const newRoom: RoomItem = {
      id: `room-${newRoomForm.roomNumber}`,
      roomNumber: newRoomForm.roomNumber,
      roomType: newRoomForm.roomType,
      floor: Number(newRoomForm.floor),
      totalBeds: Number(newRoomForm.totalBeds),
      occupiedBeds: 0,
      vacantBeds: Number(newRoomForm.totalBeds),
      rentPerBed: Number(newRoomForm.rentPerBed),
      status: 'Vacant',
      image: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=400&q=80',
      description: newRoomForm.description,
      beds: Array.from({ length: Number(newRoomForm.totalBeds) }).map((_, idx) => ({
        id: `bed-${newRoomForm.roomNumber}-${idx + 1}`,
        bedNumber: `${newRoomForm.roomNumber}-${idx + 1}`,
        bedType: 'Regular Bed',
        rent: Number(newRoomForm.rentPerBed),
        status: 'Vacant',
        amenities: ['AC', 'Attached Bathroom', 'Wardrobe'],
      })),
    };

    setRooms((prev) => [newRoom, ...prev]);
    setIsAddRoomOpen(false);
    setNewRoomForm({
      roomNumber: '',
      roomType: 'Double',
      floor: 1,
      totalBeds: 2,
      rentPerBed: 6500,
      description: '',
    });
  };

  // Fetch rooms from backend API with fallback to mock data
  const loadRooms = useCallback(async () => {
    try {
      const res = await apiFetch<any[]>('/rooms');
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        const transformed: RoomItem[] = res.data.map((r) => {
          const kindDisplay: 'Single' | 'Double' | 'Triple' =
            r.roomKind === 'SINGLE'
              ? 'Single'
              : r.roomKind === 'DOUBLE'
              ? 'Double'
              : r.roomKind === 'TRIPLE'
              ? 'Triple'
              : 'Double';

          let statusDisplay: 'Occupied' | 'Partially' | 'Vacant' | 'Maintenance' = 'Vacant';
          if (r.status === 'MAINTENANCE' || r.status === 'BLOCKED' || r.status === 'INACTIVE') {
            statusDisplay = 'Maintenance';
          } else if (r.occupiedBeds >= (r.capacity || 1)) {
            statusDisplay = 'Occupied';
          } else if (r.occupiedBeds > 0) {
            statusDisplay = 'Partially';
          }

          const mappedBeds: BedItem[] = (r.beds || []).map((b: any) => {
            const activeAlloc = b.allocations?.[0];
            const resident = activeAlloc?.stay?.resident;
            const profile = resident?.profile;

            let bStatus: 'Occupied' | 'Vacant' | 'Maintenance' = 'Vacant';
            if (b.status === 'OCCUPIED') bStatus = 'Occupied';
            else if (b.status === 'MAINTENANCE' || b.status === 'BLOCKED') bStatus = 'Maintenance';

            return {
              id: b.id,
              bedNumber: b.bedNumber || b.label,
              bedType: 'Regular Bed',
              rent: Math.round((r.monthlyRentPaise || 0) / 100),
              status: bStatus,
              resident: resident
                ? {
                    name: profile ? `${profile.firstName} ${profile.lastName || ''}`.trim() : (resident.mobile || 'Resident'),
                    phone: resident.mobile || '+91 98000 00000',
                    email: resident.user?.email || 'resident@apnaspace.in',
                    moveInDate: activeAlloc.startsAt ? new Date(activeAlloc.startsAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Active',
                    expectedMoveOut: activeAlloc.endsAt ? new Date(activeAlloc.endsAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '1 Year',
                  }
                : undefined,
              amenities: ['AC', 'Attached Bathroom', 'Study Table', 'Wardrobe'],
            };
          });

          return {
            id: r.id,
            roomNumber: r.number,
            roomType: kindDisplay,
            floor: r.floor?.number ?? 1,
            totalBeds: r.capacity || mappedBeds.length,
            occupiedBeds: r.occupiedBeds || mappedBeds.filter((b) => b.status === 'Occupied').length,
            vacantBeds: r.availableBeds || mappedBeds.filter((b) => b.status === 'Vacant').length,
            rentPerBed: Math.round((r.monthlyRentPaise || 0) / 100),
            status: statusDisplay,
            image:
              r.roomKind === 'SINGLE'
                ? 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=400&q=80'
                : r.roomKind === 'DOUBLE'
                ? 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=400&q=80'
                : 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=400&q=80',
            description: r.description || `Spacious ${kindDisplay.toLowerCase()} sharing room.`,
            beds: mappedBeds,
          };
        });
        setRooms(transformed);
      }
    } catch {
      // Fall back smoothly to INITIAL_ROOMS if unauthenticated or offline
    }
  }, []);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  // Close action menu on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActionMenuOpen(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Auto-dismiss toast
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Update Room Submit
  const handleUpdateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;
    setIsSubmitting(true);
    setActionError(null);

    if (editingRoom.totalBeds < (editingRoom.beds?.length || 0)) {
      setActionError(`Capacity (${editingRoom.totalBeds}) cannot be less than existing beds (${editingRoom.beds?.length || 0})`);
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await apiFetch<any>(`/rooms/${editingRoom.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          number: editingRoom.roomNumber,
          roomKind: editingRoom.roomType.toUpperCase(),
          capacity: Number(editingRoom.totalBeds),
          monthlyRentPaise: Number(editingRoom.rentPerBed) * 100,
          description: editingRoom.description,
          status:
            editingRoom.status === 'Maintenance'
              ? 'MAINTENANCE'
              : 'ACTIVE',
        }),
      });

      if (!res.success && res.error && !res.error.message.includes('404')) {
        setActionError(res.error.message);
      } else {
        setToast({ type: 'success', message: `Room ${editingRoom.roomNumber} updated successfully` });
      }

      setRooms((prev) =>
        prev.map((r) => (r.id === editingRoom.id ? { ...editingRoom } : r)),
      );
      setEditingRoom(null);
    } catch (err: any) {
      setActionError(err.message || 'Failed to update room');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Add Bed to Room Submit
  const handleAddBed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingBedToRoom) return;
    setIsSubmitting(true);
    setActionError(null);

    const bedLabel = newBedForm.bedNumber || `${addingBedToRoom.roomNumber}-${(addingBedToRoom.beds?.length || 0) + 1}`;
    const newBed: BedItem = {
      id: `bed-${addingBedToRoom.roomNumber}-${Date.now()}`,
      bedNumber: bedLabel,
      bedType: newBedForm.bedType,
      rent: Number(newBedForm.rent),
      status: newBedForm.status,
      amenities: newBedForm.amenities,
    };

    try {
      const res = await apiFetch<any>(`/rooms/${addingBedToRoom.id}/beds`, {
        method: 'POST',
        body: JSON.stringify({
          label: bedLabel,
          bedNumber: bedLabel,
          status: newBedForm.status === 'Maintenance' ? 'MAINTENANCE' : 'AVAILABLE',
        }),
      });

      if (res.success && res.data?.id) {
        newBed.id = res.data.id;
      }

      setRooms((prev) =>
        prev.map((r) => {
          if (r.id === addingBedToRoom.id) {
            const updatedBeds = [...(r.beds || []), newBed];
            const totalBeds = updatedBeds.length;
            const occupiedBeds = updatedBeds.filter((b) => b.status === 'Occupied').length;
            const vacantBeds = updatedBeds.filter((b) => b.status === 'Vacant').length;
            const status = computeRoomStatus(occupiedBeds, totalBeds);
            const updatedRoom: RoomItem = {
              ...r,
              totalBeds,
              occupiedBeds,
              vacantBeds,
              status,
              beds: updatedBeds,
            };
            if (managingBedsRoom?.id === r.id) setManagingBedsRoom(updatedRoom);
            if (viewingRoomDetails?.id === r.id) setViewingRoomDetails(updatedRoom);
            return updatedRoom;
          }
          return r;
        }),
      );

      setToast({ type: 'success', message: `Bed ${bedLabel} added to Room ${addingBedToRoom.roomNumber}` });
      setAddingBedToRoom(null);
    } catch (err: any) {
      setActionError(err.message || 'Failed to add bed');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Mark for Maintenance Submit
  const handleMaintenanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!maintenanceModal) return;
    setIsSubmitting(true);
    setActionError(null);

    const { room, bedId } = maintenanceModal;
    const targetBed = bedId ? room.beds?.find((b) => b.id === bedId) : null;

    try {
      if (bedId && targetBed) {
        await apiFetch(`/beds/${bedId}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'MAINTENANCE' }),
        });

        setRooms((prev) =>
          prev.map((r) => {
            if (r.id !== room.id) return r;
            const updatedBeds = (r.beds || []).map((b) =>
              b.id === bedId ? { ...b, status: 'Maintenance' as const } : b,
            );
            const occupied = updatedBeds.filter((b) => b.status === 'Occupied').length;
            const vacant = updatedBeds.filter((b) => b.status === 'Vacant').length;
            const status = computeRoomStatus(occupied, updatedBeds.length);
            const updated: RoomItem = {
              ...r,
              occupiedBeds: occupied,
              vacantBeds: vacant,
              status,
              beds: updatedBeds,
            };
            if (managingBedsRoom?.id === r.id) setManagingBedsRoom(updated);
            if (viewingRoomDetails?.id === r.id) setViewingRoomDetails(updated);
            return updated;
          }),
        );
        setToast({
          type: 'success',
          message: `Bed ${targetBed.bedNumber} marked for maintenance: ${maintenanceForm.reason}`,
        });
      } else {
        await apiFetch(`/rooms/${room.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'MAINTENANCE' }),
        });

        setRooms((prev) =>
          prev.map((r) =>
            r.id === room.id
              ? {
                  ...r,
                  status: 'Maintenance' as const,
                  beds: (r.beds || []).map((b) =>
                    b.status === 'Occupied' ? b : { ...b, status: 'Maintenance' as const },
                  ),
                }
              : r,
          ),
        );
        setToast({
          type: 'success',
          message: `Room ${room.roomNumber} marked for maintenance (${maintenanceForm.reason})`,
        });
      }

      setMaintenanceModal(null);
    } catch (err: any) {
      setActionError(err.message || 'Failed to update maintenance status');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Restore Availability Submit
  const handleRestoreSubmit = async (room: RoomItem, bedId?: string) => {
    setIsSubmitting(true);
    setActionError(null);

    try {
      if (bedId) {
        await apiFetch(`/beds/${bedId}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'AVAILABLE' }),
        });

        setRooms((prev) =>
          prev.map((r) => {
            if (r.id !== room.id) return r;
            const updatedBeds = (r.beds || []).map((b) =>
              b.id === bedId ? { ...b, status: 'Vacant' as const } : b,
            );
            const occupied = updatedBeds.filter((b) => b.status === 'Occupied').length;
            const vacant = updatedBeds.filter((b) => b.status === 'Vacant').length;
            const status = computeRoomStatus(occupied, updatedBeds.length);
            const updated: RoomItem = {
              ...r,
              occupiedBeds: occupied,
              vacantBeds: vacant,
              status,
              beds: updatedBeds,
            };
            if (managingBedsRoom?.id === r.id) setManagingBedsRoom(updated);
            if (viewingRoomDetails?.id === r.id) setViewingRoomDetails(updated);
            return updated;
          }),
        );
        setToast({ type: 'success', message: 'Bed restored to available' });
      } else {
        await apiFetch(`/rooms/${room.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'ACTIVE' }),
        });

        setRooms((prev) =>
          prev.map((r) => {
            if (r.id !== room.id) return r;
            const updatedBeds = (r.beds || []).map((b) =>
              b.status === 'Maintenance' ? { ...b, status: 'Vacant' as const } : b,
            );
            const occupied = updatedBeds.filter((b) => b.status === 'Occupied').length;
            const vacant = updatedBeds.filter((b) => b.status === 'Vacant').length;
            const status = computeRoomStatus(occupied, updatedBeds.length);
            const updated: RoomItem = {
              ...r,
              occupiedBeds: occupied,
              vacantBeds: vacant,
              status,
              beds: updatedBeds,
            };
            return updated;
          }),
        );
        setToast({ type: 'success', message: `Room ${room.roomNumber} restored to active availability` });
      }

      setRestoreModal(null);
    } catch (err: any) {
      setActionError(err.message || 'Failed to restore availability');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete or Archive Room Submit
  const handleDeleteOrArchiveSubmit = async (room: RoomItem) => {
    setIsSubmitting(true);
    setActionError(null);

    if (room.occupiedBeds > 0) {
      setActionError('Cannot delete or archive a room with occupied beds. Complete resident checkout first.');
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await apiFetch<any>(`/rooms/${room.id}`, {
        method: 'DELETE',
      });

      if (res.data?.archived) {
        setRooms((prev) =>
          prev.map((r) =>
            r.id === room.id
              ? {
                  ...r,
                  status: 'Maintenance' as const,
                  beds: (r.beds || []).map((b) => ({ ...b, status: 'Maintenance' as const })),
                }
              : r,
          ),
        );
        setToast({
          type: 'info',
          message: `Room ${room.roomNumber} safely archived. Historical stays and billing records remain intact.`,
        });
      } else {
        setRooms((prev) => prev.filter((r) => r.id !== room.id));
        setToast({
          type: 'success',
          message: `Room ${room.roomNumber} permanently deleted.`,
        });
      }

      setDeleteArchiveModal(null);
    } catch (err: any) {
      setActionError(err.message || 'Failed to delete or archive room');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle individual bed status in Manage Beds
  const handleToggleBedStatus = async (room: RoomItem, bed: BedItem, newStatus: 'AVAILABLE' | 'MAINTENANCE' | 'BLOCKED') => {
    if (bed.status === 'Occupied') {
      setToast({
        type: 'error',
        message: 'Occupied bed cannot be changed directly. Use Resident Checkout workflow.',
      });
      return;
    }

    try {
      await apiFetch(`/beds/${bed.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });

      const mappedStatus: 'Occupied' | 'Vacant' | 'Maintenance' =
        newStatus === 'AVAILABLE' ? 'Vacant' : 'Maintenance';

      setRooms((prev) =>
        prev.map((r) => {
          if (r.id !== room.id) return r;
          const updatedBeds = (r.beds || []).map((b) =>
            b.id === bed.id ? { ...b, status: mappedStatus } : b,
          );
          const occupied = updatedBeds.filter((b) => b.status === 'Occupied').length;
          const vacant = updatedBeds.filter((b) => b.status === 'Vacant').length;
          const status = computeRoomStatus(occupied, updatedBeds.length);
          const updatedRoom: RoomItem = {
            ...r,
            occupiedBeds: occupied,
            vacantBeds: vacant,
            status,
            beds: updatedBeds,
          };
          if (managingBedsRoom?.id === room.id) setManagingBedsRoom(updatedRoom);
          if (viewingRoomDetails?.id === room.id) setViewingRoomDetails(updatedRoom);
          return updatedRoom;
        }),
      );

      setToast({
        type: 'success',
        message: `Bed ${bed.bedNumber} marked as ${newStatus.toLowerCase()}`,
      });
    } catch (err: any) {
      setToast({ type: 'error', message: err.message || 'Failed to update bed status' });
    }
  };

  // Bulk Apply
  const handleApplyBulkAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (bulkActionForm.action === 'Mark as Maintenance') {
      setRooms((prev) =>
        prev.map((r) =>
          selectedRoomIds.includes(r.id) ? { ...r, status: 'Maintenance' } : r,
        ),
      );
    }
    setIsBulkActionOpen(false);
    setSelectedRoomIds([]);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Breadcrumb & Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
            <Link href="/owner/properties" className="hover:text-blue-600 transition">Properties</Link>
            <span>&gt;</span>
            <span className="text-slate-700 font-semibold">Sunrise PG</span>
            <span>&gt;</span>
            <span className="text-blue-600 font-semibold">Rooms &amp; Beds</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Rooms &amp; Beds</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your room inventory, beds, rent and occupancy. Keep everything organized in one place.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/pg/demo-pg-alpha"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-subtle transition"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
            <span>View Public Listing</span>
          </Link>
          <button
            type="button"
            onClick={() => setIsAddRoomOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition active:scale-98"
          >
            <Plus className="w-4 h-4" />
            <span>Add Room</span>
          </button>
        </div>
      </div>

      {/* 5 KPI Top Cards (Exact match to Mockup) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Total Rooms */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-subtle hover:border-purple-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Rooms</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Home className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-900">{stats.totalRooms}</span>
            <span className="text-[11px] font-bold text-emerald-600 flex items-center">
              &uarr; 12%
            </span>
          </div>
        </div>

        {/* Total Beds */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-subtle hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Beds</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Bed className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-900">{stats.totalBeds}</span>
            <span className="text-[11px] font-bold text-emerald-600 flex items-center">
              &uarr; 8%
            </span>
          </div>
        </div>

        {/* Occupied Beds */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-subtle hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Occupied Beds</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-900">{stats.occupiedBeds}</span>
            <span className="text-[11px] font-semibold text-emerald-600">
              {stats.occupancyRate}% Occupancy
            </span>
          </div>
        </div>

        {/* Vacant Beds */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-subtle hover:border-cyan-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Vacant Beds</span>
            <div className="w-8 h-8 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
              <DoorOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-900">{stats.vacantBeds}</span>
            <span className="text-[11px] font-semibold text-blue-600">
              {stats.vacantRate}% Available
            </span>
          </div>
        </div>

        {/* Maintenance */}
        <div className="col-span-2 lg:col-span-1 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-subtle hover:border-rose-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Maintenance</span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-900">{stats.maintenanceBeds}</span>
            <span className="text-[11px] font-semibold text-rose-600">
              {stats.maintenanceRate}% Beds
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Rooms Table (Left) + Overview & Activity (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column (2 Cols on lg) */}
        <div className="lg:col-span-2 space-y-4">
          {/* Tabs & Filters Toolbar */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-subtle flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  activeTab === 'all'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                All Rooms ({tabCounts.all})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('occupied')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  activeTab === 'occupied'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                Occupied ({tabCounts.occupied})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('vacant')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  activeTab === 'vacant'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                Vacant ({tabCounts.vacant})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('maintenance')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  activeTab === 'maintenance'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                Maintenance ({tabCounts.maintenance})
              </button>
            </div>

            {/* Dropdown Filters */}
            <div className="flex items-center gap-2">
              <select
                value={floorFilter}
                onChange={(e) => setFloorFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="All">All Floors</option>
                <option value="1">Floor 1</option>
                <option value="2">Floor 2</option>
                <option value="3">Floor 3</option>
                <option value="4">Floor 4</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="All">All Room Types</option>
                <option value="Single">Single</option>
                <option value="Double">Double</option>
                <option value="Triple">Triple</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="All">All Statuses...</option>
                <option value="Occupied">Occupied</option>
                <option value="Partially">Partially</option>
                <option value="Vacant">Vacant</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
          </div>

          {/* Bulk Action Bar (when selected) */}
          {selectedRoomIds.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-center justify-between animate-in fade-in slide-in-from-top-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
                <CheckCircle2 className="w-4 h-4 text-blue-600" />
                <span>{selectedRoomIds.length} room(s) selected</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsBulkActionOpen(true)}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 shadow-xs transition"
                >
                  Bulk Actions
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRoomIds([])}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Table Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-subtle overflow-visible relative">
            <div className="overflow-x-auto min-h-[460px] pb-32">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-3.5 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={
                          filteredRooms.length > 0 &&
                          selectedRoomIds.length === filteredRooms.length
                        }
                        onChange={handleSelectAll}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                    </th>
                    <th className="py-3 px-2 w-14"></th>
                    <th className="py-3 px-3">Room No.</th>
                    <th className="py-3 px-3">Room Type</th>
                    <th className="py-3 px-3 text-center">Floor</th>
                    <th className="py-3 px-3 text-center">Beds</th>
                    <th className="py-3 px-3 text-center">Occupied</th>
                    <th className="py-3 px-3 text-center">Vacant</th>
                    <th className="py-3 px-3">Rent / Bed</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {filteredRooms.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-12 text-center text-slate-400">
                        No rooms match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredRooms.map((room, idx) => {
                      const isSelected = selectedRoomIds.includes(room.id);
                      const isMenuOpen = actionMenuOpen === room.id;
                      const isNearBottom = idx >= filteredRooms.length - 2 && filteredRooms.length > 2;

                      return (
                        <tr
                          key={room.id}
                          className={`hover:bg-slate-50/80 transition relative ${
                            isSelected ? 'bg-blue-50/30' : ''
                          }`}
                        >
                          <td className="py-3 px-3.5 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelect(room.id)}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                          </td>
                          <td className="py-3 px-2">
                            <img
                              src={room.image}
                              alt={`Room ${room.roomNumber}`}
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                            />
                          </td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => setViewingRoomDetails(room)}
                              className="font-bold text-slate-900 hover:text-blue-600 text-left transition"
                            >
                              {room.roomNumber}
                            </button>
                          </td>
                          <td className="py-3 px-3 text-slate-600">{room.roomType}</td>
                          <td className="py-3 px-3 text-center text-slate-600">{room.floor}</td>
                          <td className="py-3 px-3 text-center font-bold text-slate-900">
                            {room.totalBeds}
                          </td>
                          <td className="py-3 px-3 text-center font-bold text-emerald-600">
                            {room.occupiedBeds}
                          </td>
                          <td className="py-3 px-3 text-center font-bold text-blue-600">
                            {room.vacantBeds}
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-900">
                            ₹{room.rentPerBed.toLocaleString()}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                room.status === 'Occupied'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : room.status === 'Partially'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : room.status === 'Vacant'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {room.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right relative">
                            <div className="flex items-center justify-end">
                              <button
                                type="button"
                                id={`room-actions-btn-${room.id}`}
                                aria-haspopup="true"
                                aria-expanded={isMenuOpen}
                                aria-label={`Actions for Room ${room.roomNumber}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActionMenuOpen((prev) => (prev === room.id ? null : room.id));
                                }}
                                className={`p-1.5 rounded-xl border transition ${
                                  isMenuOpen
                                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                                    : 'bg-white text-slate-500 border-slate-200 hover:text-slate-900 hover:bg-slate-100 hover:border-slate-300'
                                }`}
                                title="Room Actions"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>

                              {/* Dropdown Menu */}
                              {isMenuOpen && (
                                <>
                                  {/* Outside Click Backdrop */}
                                  <div
                                    className="fixed inset-0 z-40 cursor-default"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActionMenuOpen(null);
                                    }}
                                  />

                                  <div
                                    role="menu"
                                    aria-orientation="vertical"
                                    aria-labelledby={`room-actions-btn-${room.id}`}
                                    className={`absolute right-3 z-50 w-64 bg-white/98 backdrop-blur-xl rounded-2xl shadow-2xl border border-slate-200/90 py-2 text-left text-xs divide-y divide-slate-100/90 ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-150 ${
                                      isNearBottom ? 'bottom-11' : 'top-11'
                                    }`}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {/* Menu Header badge */}
                                    <div className="px-3 pb-2 pt-0.5 flex items-center justify-between">
                                      <span className="font-extrabold text-[11px] text-slate-800 tracking-wide uppercase">
                                        Room {room.roomNumber}
                                      </span>
                                      <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                                        Floor {room.floor}
                                      </span>
                                    </div>

                                    {/* Action Group 1: Inspect & Edit */}
                                    <div className="py-1 px-1.5 space-y-0.5">
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setActionMenuOpen(null);
                                          setViewingRoomDetails(room);
                                        }}
                                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-slate-700 hover:bg-blue-50/80 hover:text-blue-700 font-medium transition group"
                                      >
                                        <div className="flex items-center gap-2.5">
                                          <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition">
                                            <Eye className="w-3.5 h-3.5" />
                                          </div>
                                          <span className="font-semibold text-xs text-slate-800 group-hover:text-blue-700">View Room Details</span>
                                        </div>
                                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition" />
                                      </button>

                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setActionMenuOpen(null);
                                          setEditingRoom(room);
                                        }}
                                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-slate-700 hover:bg-slate-100/80 font-medium transition group"
                                      >
                                        <div className="flex items-center gap-2.5">
                                          <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition">
                                            <Edit className="w-3.5 h-3.5" />
                                          </div>
                                          <span className="font-semibold text-xs text-slate-800">Edit Room</span>
                                        </div>
                                      </button>

                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setActionMenuOpen(null);
                                          setManagingBedsRoom(room);
                                        }}
                                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-slate-700 hover:bg-slate-100/80 font-medium transition group"
                                      >
                                        <div className="flex items-center gap-2.5">
                                          <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition">
                                            <Bed className="w-3.5 h-3.5" />
                                          </div>
                                          <span className="font-semibold text-xs text-slate-800">Manage Beds</span>
                                        </div>
                                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700">
                                          {room.totalBeds} Beds
                                        </span>
                                      </button>
                                    </div>

                                    {/* Action Group 2: Status & Maintenance */}
                                    <div className="py-1 px-1.5 space-y-0.5">
                                      {room.status === 'Maintenance' ? (
                                        <button
                                          type="button"
                                          role="menuitem"
                                          onClick={() => {
                                            setActionMenuOpen(null);
                                            setRestoreModal({ room });
                                          }}
                                          className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-emerald-700 hover:bg-emerald-50/80 font-medium transition group"
                                        >
                                          <div className="flex items-center gap-2.5">
                                            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition">
                                              <CheckCircle2 className="w-3.5 h-3.5" />
                                            </div>
                                            <span className="font-semibold text-xs text-emerald-800">Restore to Available</span>
                                          </div>
                                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          role="menuitem"
                                          onClick={() => {
                                            setActionMenuOpen(null);
                                            setMaintenanceModal({ room });
                                          }}
                                          className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-amber-800 hover:bg-amber-50/80 font-medium transition group"
                                        >
                                          <div className="flex items-center gap-2.5">
                                            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition">
                                              <Wrench className="w-3.5 h-3.5" />
                                            </div>
                                            <span className="font-semibold text-xs text-amber-900">Mark for Maintenance</span>
                                          </div>
                                        </button>
                                      )}
                                    </div>

                                    {/* Action Group 3: Destructive Delete / Archive */}
                                    <div className="py-1 px-1.5">
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setActionMenuOpen(null);
                                          setDeleteArchiveModal(room);
                                        }}
                                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-rose-600 hover:bg-rose-50/80 font-medium transition group"
                                      >
                                        <div className="flex items-center gap-2.5">
                                          <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center group-hover:bg-rose-600 group-hover:text-white transition">
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </div>
                                          <span className="font-semibold text-xs text-rose-700">Delete or Archive</span>
                                        </div>
                                      </button>
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination footer */}
            <div className="p-3.5 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
              <span>Showing 1-10 of {rooms.length} rooms</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="px-2.5 py-1 rounded bg-blue-600 text-white font-bold"
                >
                  1
                </button>
                <button
                  type="button"
                  className="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                >
                  2
                </button>
                <button
                  type="button"
                  className="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                >
                  3
                </button>
                <span className="px-1 text-slate-400">...</span>
                <button
                  type="button"
                  className="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                >
                  5
                </button>
                <span className="text-slate-400 ml-2">10 / page</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Widgets (Floor-wise Overview & Recent Activity) */}
        <div className="space-y-6">
          {/* Floor-wise Overview Widget */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-subtle space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Floor-wise Overview</h2>
              <div className="flex bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setOverviewMode('floors')}
                  className={`px-2 py-1 rounded-md transition ${
                    overviewMode === 'floors'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  By Floors
                </button>
                <button
                  type="button"
                  onClick={() => setOverviewMode('types')}
                  className={`px-2 py-1 rounded-md transition ${
                    overviewMode === 'types'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  By Room Type
                </button>
              </div>
            </div>

            {overviewMode === 'floors' ? (
              <div className="space-y-3.5 text-xs">
                {/* Floor 1 */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-slate-700 font-semibold">
                    <span>Floor 1</span>
                    <span className="text-slate-500 font-normal">
                      8/10 occupied <strong className="text-slate-900 font-bold ml-1">80%</strong>
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: '80%' }} />
                  </div>
                </div>

                {/* Floor 2 */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-slate-700 font-semibold">
                    <span>Floor 2</span>
                    <span className="text-slate-500 font-normal">
                      9/12 occupied <strong className="text-slate-900 font-bold ml-1">75%</strong>
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-blue-500 h-full rounded-full" style={{ width: '75%' }} />
                  </div>
                </div>

                {/* Floor 3 */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-slate-700 font-semibold">
                    <span>Floor 3</span>
                    <span className="text-slate-500 font-normal">
                      6/10 occupied <strong className="text-slate-900 font-bold ml-1">60%</strong>
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-amber-500 h-full rounded-full" style={{ width: '60%' }} />
                  </div>
                </div>

                {/* Floor 4 */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-slate-700 font-semibold">
                    <span>Floor 4</span>
                    <span className="text-slate-500 font-normal">
                      4/8 occupied <strong className="text-slate-900 font-bold ml-1">50%</strong>
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-cyan-500 h-full rounded-full" style={{ width: '50%' }} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-slate-700 font-semibold">
                    <span>Single Rooms</span>
                    <span className="text-slate-500">85%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-purple-500 h-full rounded-full" style={{ width: '85%' }} />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-slate-700 font-semibold">
                    <span>Double Sharing</span>
                    <span className="text-slate-500">83%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-blue-500 h-full rounded-full" style={{ width: '83%' }} />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-slate-700 font-semibold">
                    <span>Triple Sharing</span>
                    <span className="text-slate-500">80%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: '80%' }} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Recent Activity Widget */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-subtle space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Recent Activity</h2>
              <button
                type="button"
                className="text-[11px] font-bold text-blue-600 hover:text-blue-700"
              >
                View All
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900 leading-snug">
                    Room 103 marked for maintenance
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">2 hours ago</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900 leading-snug">
                    Bed 103-2 vacated by Amit Kumar
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">4 hours ago</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900 leading-snug">
                    New bed added in Room 201
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">6 hours ago</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-purple-500 mt-1.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900 leading-snug">
                    Room 102 fully occupied
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">8 hours ago</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900 leading-snug">
                    Rent updated for Room 301
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">1 day ago</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= MODAL 1: ADD ROOM ================= */}
      {isAddRoomOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-black text-slate-900 text-base">Add Room</h3>
              <button
                type="button"
                onClick={() => setIsAddRoomOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRoom} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Room Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="201"
                    value={newRoomForm.roomNumber}
                    onChange={(e) =>
                      setNewRoomForm({ ...newRoomForm, roomNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Room Type *</label>
                  <select
                    value={newRoomForm.roomType}
                    onChange={(e) =>
                      setNewRoomForm({
                        ...newRoomForm,
                        roomType: e.target.value as any,
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    <option value="Single">Single</option>
                    <option value="Double">Double</option>
                    <option value="Triple">Triple</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Floor *</label>
                  <select
                    value={newRoomForm.floor}
                    onChange={(e) =>
                      setNewRoomForm({ ...newRoomForm, floor: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    <option value={1}>Floor 1</option>
                    <option value={2}>Floor 2</option>
                    <option value={3}>Floor 3</option>
                    <option value={4}>Floor 4</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Total Beds *</label>
                  <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50 overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setNewRoomForm({
                          ...newRoomForm,
                          totalBeds: Math.max(1, newRoomForm.totalBeds - 1),
                        })
                      }
                      className="px-3 py-2 text-slate-600 hover:bg-slate-200 font-bold"
                    >
                      -
                    </button>
                    <span className="flex-1 text-center font-bold text-slate-900">
                      {newRoomForm.totalBeds}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setNewRoomForm({
                          ...newRoomForm,
                          totalBeds: newRoomForm.totalBeds + 1,
                        })
                      }
                      className="px-3 py-2 text-slate-600 hover:bg-slate-200 font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Rent per Bed (₹) *</label>
                <input
                  type="number"
                  required
                  placeholder="6500"
                  value={newRoomForm.rentPerBed}
                  onChange={(e) =>
                    setNewRoomForm({ ...newRoomForm, rentPerBed: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="e.g., Spacious room with attached bathroom"
                  value={newRoomForm.description}
                  onChange={(e) =>
                    setNewRoomForm({ ...newRoomForm, description: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Photos</label>
                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-4 text-center hover:border-blue-400 transition cursor-pointer bg-slate-50">
                  <Upload className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                  <p className="text-[11px] font-bold text-blue-600">Upload Photos</p>
                  <p className="text-[10px] text-slate-400">Add room images</p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddRoomOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-700 font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs"
                >
                  Create Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: EDIT ROOM ================= */}
      {editingRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-black text-slate-900 text-base">Edit Room</h3>
              <button
                type="button"
                onClick={() => setEditingRoom(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateRoom} className="space-y-4 text-xs">
              <div className="relative rounded-2xl overflow-hidden h-32 border border-slate-200">
                <img
                  src={editingRoom.image}
                  alt={editingRoom.roomNumber}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  className="absolute bottom-2 right-2 px-3 py-1 bg-slate-900/80 backdrop-blur-sm text-white rounded-lg text-[10px] font-bold"
                >
                  Change Photo
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Room Number *</label>
                  <input
                    type="text"
                    required
                    value={editingRoom.roomNumber}
                    onChange={(e) =>
                      setEditingRoom({ ...editingRoom, roomNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Room Type *</label>
                  <select
                    value={editingRoom.roomType}
                    onChange={(e) =>
                      setEditingRoom({ ...editingRoom, roomType: e.target.value as any })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  >
                    <option value="Single">Single</option>
                    <option value="Double">Double</option>
                    <option value="Triple">Triple</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Floor *</label>
                  <select
                    value={editingRoom.floor}
                    onChange={(e) =>
                      setEditingRoom({ ...editingRoom, floor: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  >
                    <option value={1}>Floor 1</option>
                    <option value={2}>Floor 2</option>
                    <option value={3}>Floor 3</option>
                    <option value={4}>Floor 4</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status *</label>
                  <select
                    value={editingRoom.status}
                    onChange={(e) =>
                      setEditingRoom({ ...editingRoom, status: e.target.value as any })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  >
                    <option value="Occupied">Occupied</option>
                    <option value="Partially">Partially</option>
                    <option value="Vacant">Vacant</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Rent per Bed (₹) *</label>
                <input
                  type="number"
                  required
                  value={editingRoom.rentPerBed}
                  onChange={(e) =>
                    setEditingRoom({
                      ...editingRoom,
                      rentPerBed: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingRoom.description || ''}
                  onChange={(e) =>
                    setEditingRoom({ ...editingRoom, description: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>

              {actionError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{actionError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setEditingRoom(null);
                    setActionError(null);
                  }}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-700 font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs disabled:opacity-60 flex items-center gap-2"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmitting ? 'Saving...' : 'Update Room'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: ADD BED TO ROOM ================= */}
      {addingBedToRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-black text-slate-900 text-base">
                Add Bed to Room {addingBedToRoom.roomNumber}
              </h3>
              <button
                type="button"
                onClick={() => setAddingBedToRoom(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddBed} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Bed Number *</label>
                  <input
                    type="text"
                    required
                    placeholder={`${addingBedToRoom.roomNumber}-2`}
                    value={newBedForm.bedNumber}
                    onChange={(e) =>
                      setNewBedForm({ ...newBedForm, bedNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Bed Type</label>
                  <select
                    value={newBedForm.bedType}
                    onChange={(e) =>
                      setNewBedForm({ ...newBedForm, bedType: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  >
                    <option value="Regular Bed">Regular Bed</option>
                    <option value="Bunk Bed - Lower">Bunk Bed - Lower</option>
                    <option value="Bunk Bed - Upper">Bunk Bed - Upper</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Rent (₹) *</label>
                  <input
                    type="number"
                    required
                    value={newBedForm.rent}
                    onChange={(e) =>
                      setNewBedForm({ ...newBedForm, rent: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={newBedForm.status}
                    onChange={(e) =>
                      setNewBedForm({ ...newBedForm, status: e.target.value as any })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  >
                    <option value="Vacant">Vacant</option>
                    <option value="Occupied">Occupied</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-2">Amenities (Optional)</label>
                <div className="grid grid-cols-2 gap-2">
                  {['AC', 'Attached Bathroom', 'Window', 'Study Table', 'Wardrobe', 'Extra Storage'].map(
                    (am) => {
                      const checked = newBedForm.amenities.includes(am);
                      return (
                        <label
                          key={am}
                          className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setNewBedForm({
                                ...newBedForm,
                                amenities: checked
                                  ? newBedForm.amenities.filter((a) => a !== am)
                                  : [...newBedForm.amenities, am],
                              });
                            }}
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-xs text-slate-700 font-medium">{am}</span>
                        </label>
                      );
                    },
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAddingBedToRoom(null)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-700 font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs"
                >
                  Add Bed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: BED DETAILS ================= */}
      {selectedBedDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-black text-slate-900 text-base">Bed Details</h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-bold text-sm text-blue-600">{selectedBedDetails.bedNumber}</span>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      selectedBedDetails.status === 'Occupied'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}
                  >
                    {selectedBedDetails.status}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBedDetails(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedBedDetails.resident ? (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                    {selectedBedDetails.resident.name[0]}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-xs">
                      {selectedBedDetails.resident.name}
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      {selectedBedDetails.resident.phone}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {selectedBedDetails.resident.email}
                    </p>
                  </div>
                </div>
                <Link
                  href="/owner/residents"
                  className="px-2.5 py-1 bg-white border border-slate-200 text-slate-700 hover:text-blue-600 rounded-lg text-[10px] font-bold shadow-xs transition"
                >
                  View Resident
                </Link>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                This bed is currently vacant and available for allocation.
              </div>
            )}

            <div className="space-y-2 text-xs divide-y divide-slate-100">
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Rent per Month</span>
                <span className="font-bold text-slate-900">
                  ₹{selectedBedDetails.rent.toLocaleString()}
                </span>
              </div>
              {selectedBedDetails.resident && (
                <>
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Move-in Date</span>
                    <span className="font-semibold text-slate-700">
                      {selectedBedDetails.resident.moveInDate}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-500">Expected Move-out</span>
                    <span className="font-semibold text-slate-700">
                      {selectedBedDetails.resident.expectedMoveOut}
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Amenities</span>
                <span className="font-semibold text-slate-700">
                  {selectedBedDetails.amenities.join(', ')}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 text-xs font-bold">
              <button
                type="button"
                onClick={() => setSelectedBedDetails(null)}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs transition"
              >
                Change Resident
              </button>
              <button
                type="button"
                onClick={() => setSelectedBedDetails(null)}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition"
              >
                Mark as Vacant
              </button>
              <button
                type="button"
                onClick={() => setSelectedBedDetails(null)}
                className="w-full py-2 text-rose-600 hover:bg-rose-50 rounded-xl transition"
              >
                Move to Maintenance
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 5: BULK ACTIONS ================= */}
      {isBulkActionOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-black text-slate-900 text-base">Bulk Actions</h3>
              <button
                type="button"
                onClick={() => setIsBulkActionOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleApplyBulkAction} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Selected Rooms/Beds
                </label>
                <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 border border-slate-200 rounded-2xl">
                  {selectedRoomIds.slice(0, 3).map((id) => {
                    const r = rooms.find((rm) => rm.id === id);
                    return (
                      <span
                        key={id}
                        className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-bold text-slate-800 text-[11px]"
                      >
                        Room {r?.roomNumber || id}
                      </span>
                    );
                  })}
                  {selectedRoomIds.length > 3 && (
                    <span className="px-2 py-1 text-slate-500 font-bold text-[11px]">
                      +{selectedRoomIds.length - 3} more
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Action *</label>
                <select
                  value={bulkActionForm.action}
                  onChange={(e) =>
                    setBulkActionForm({ ...bulkActionForm, action: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium"
                >
                  <option value="Mark as Maintenance">Mark as Maintenance</option>
                  <option value="Set as Vacant">Set as Vacant</option>
                  <option value="Update Rent">Update Rent</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Reason *</label>
                <textarea
                  rows={2}
                  required
                  value={bulkActionForm.reason}
                  onChange={(e) =>
                    setBulkActionForm({ ...bulkActionForm, reason: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={bulkActionForm.startDate}
                    onChange={(e) =>
                      setBulkActionForm({ ...bulkActionForm, startDate: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Expected End Date</label>
                  <input
                    type="date"
                    value={bulkActionForm.endDate}
                    onChange={(e) =>
                      setBulkActionForm({ ...bulkActionForm, endDate: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsBulkActionOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-700 font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-xs"
                >
                  Apply to {selectedRoomIds.length} Rooms
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= TOAST NOTIFICATION ================= */}
      {toast && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-900 text-white shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-top-2 duration-150 text-xs font-medium">
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded-md text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ================= DRAWER: VIEW ROOM DETAILS ================= */}
      {viewingRoomDetails && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/60 backdrop-blur-sm transition-opacity"
          onClick={() => setViewingRoomDetails(null)}
        >
          <div
            className="bg-white h-full max-w-lg w-full p-6 shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200 border-l border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-black text-slate-900 text-xl tracking-tight">
                        Room {viewingRoomDetails.roomNumber}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          viewingRoomDetails.status === 'Occupied'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : viewingRoomDetails.status === 'Partially'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : viewingRoomDetails.status === 'Vacant'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {viewingRoomDetails.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                      <span>{viewingRoomDetails.roomType} Room</span>
                      <span>&bull;</span>
                      <span>Floor {viewingRoomDetails.floor}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingRoomDetails(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                  aria-label="Close details"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Room Hero Image */}
              <div className="relative rounded-2xl overflow-hidden h-44 border border-slate-200/80 shadow-xs group">
                <img
                  src={viewingRoomDetails.image}
                  alt={viewingRoomDetails.roomNumber}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-2.5 left-3 text-white text-xs font-semibold flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-lg bg-black/40 backdrop-blur-md text-[10px] uppercase font-bold tracking-wider">
                    Floor {viewingRoomDetails.floor}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-black/40 backdrop-blur-md text-[10px] font-medium">
                    {viewingRoomDetails.roomType}
                  </span>
                </div>
              </div>

              {/* Occupancy summary with Visual Progress Bar */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/60 border border-slate-200/80 space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-white border border-slate-200/60 shadow-xs">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Beds</p>
                    <p className="text-lg font-black text-slate-900 mt-0.5">{viewingRoomDetails.totalBeds}</p>
                  </div>
                  <div className="p-2 rounded-xl bg-white border border-slate-200/60 shadow-xs">
                    <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">Occupied</p>
                    <p className="text-lg font-black text-emerald-600 mt-0.5">{viewingRoomDetails.occupiedBeds}</p>
                  </div>
                  <div className="p-2 rounded-xl bg-white border border-slate-200/60 shadow-xs">
                    <p className="text-[10px] text-blue-600 font-bold uppercase tracking-wider">Available</p>
                    <p className="text-lg font-black text-blue-600 mt-0.5">{viewingRoomDetails.vacantBeds}</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                    <span>Occupancy Rate</span>
                    <span>
                      {Math.round(
                        (viewingRoomDetails.occupiedBeds / (viewingRoomDetails.totalBeds || 1)) * 100,
                      )}% Filled
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        viewingRoomDetails.occupiedBeds === viewingRoomDetails.totalBeds
                          ? 'bg-emerald-500'
                          : viewingRoomDetails.occupiedBeds > 0
                          ? 'bg-amber-500'
                          : 'bg-blue-500'
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          (viewingRoomDetails.occupiedBeds / (viewingRoomDetails.totalBeds || 1)) * 100,
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Pricing & Quick Shortcuts */}
              <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-medium text-slate-500">Rent per Bed</span>
                  <p className="text-lg font-black text-slate-900 tracking-tight">
                    ₹{viewingRoomDetails.rentPerBed.toLocaleString()} <span className="text-xs font-normal text-slate-500">/ month</span>
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const r = viewingRoomDetails;
                      setViewingRoomDetails(null);
                      setEditingRoom(r);
                    }}
                    className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 hover:text-blue-600 hover:border-blue-300 rounded-xl text-xs font-bold shadow-xs transition"
                  >
                    Edit Room
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const r = viewingRoomDetails;
                      setViewingRoomDetails(null);
                      setManagingBedsRoom(r);
                    }}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs shadow-blue-500/20 transition"
                  >
                    Manage Beds
                  </button>
                </div>
              </div>

              {viewingRoomDetails.description && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
                  <span className="font-bold text-slate-800 block mb-1">Room Notes</span>
                  <p className="leading-relaxed">{viewingRoomDetails.description}</p>
                </div>
              )}

              {/* Beds & Resident Assignments */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Beds &amp; Allocations ({viewingRoomDetails.beds?.length || 0})
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Capacity: {viewingRoomDetails.totalBeds} Beds
                  </span>
                </div>

                {(viewingRoomDetails.beds || []).length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    No beds configured yet. Click Add Bed below.
                  </p>
                ) : (
                  (viewingRoomDetails.beds || []).map((bed) => (
                    <div
                      key={bed.id}
                      className="p-3.5 rounded-2xl border border-slate-200/90 bg-white hover:border-blue-300 hover:shadow-xs transition space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">
                            <Bed className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 text-xs">Bed {bed.bedNumber}</span>
                              <span
                                className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                                  bed.status === 'Occupied'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : bed.status === 'Maintenance'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : 'bg-blue-50 text-blue-700 border-blue-200'
                                }`}
                              >
                                {bed.status}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-500">₹{bed.rent.toLocaleString()} / month</span>
                          </div>
                        </div>

                        {bed.status === 'Occupied' ? (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">
                            Allocated
                          </span>
                        ) : bed.status === 'Maintenance' ? (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-lg">
                            Maintenance
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-lg">
                            Available
                          </span>
                        )}
                      </div>

                      {bed.resident ? (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs space-y-1.5">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-600 text-white font-bold text-[10px] flex items-center justify-center">
                                {bed.resident.name.charAt(0)}
                              </div>
                              <span className="font-bold text-slate-900">{bed.resident.name}</span>
                            </div>
                            <a
                              href={`tel:${bed.resident.phone}`}
                              className="text-blue-600 hover:text-blue-700 font-mono text-[11px] flex items-center gap-1 hover:underline"
                            >
                              <Phone className="w-3 h-3" />
                              <span>{bed.resident.phone}</span>
                            </a>
                          </div>
                          <div className="text-[10px] text-slate-500 flex justify-between pt-1 border-t border-slate-200/50">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              Move-in: {bed.resident.moveInDate}
                            </span>
                            <span>Expected checkout: {bed.resident.expectedMoveOut}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-slate-50/70 border border-dashed border-slate-200 text-[11px] text-slate-500 flex items-center justify-between">
                          <span>Bed is vacant and ready for booking</span>
                          <span className="text-blue-600 font-bold text-[10px]">Open</span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Sticky Drawer Footer */}
            <div className="pt-4 border-t border-slate-100 flex gap-2">
              <button
                type="button"
                onClick={() => setViewingRoomDetails(null)}
                className="w-1/3 py-2.5 px-3 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const r = viewingRoomDetails;
                  setViewingRoomDetails(null);
                  setAddingBedToRoom(r);
                }}
                className="w-2/3 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition"
              >
                <Plus className="w-4 h-4" />
                <span>Add Bed</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: MANAGE BEDS ================= */}
      {managingBedsRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          onClick={() => setManagingBedsRoom(null)}
        >
          <div
            className="bg-white rounded-3xl border border-slate-200/90 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Bed className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">
                    Manage Beds &bull; Room {managingBedsRoom.roomNumber}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {managingBedsRoom.beds?.length || 0} of {managingBedsRoom.totalBeds} capacity used
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setManagingBedsRoom(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {(managingBedsRoom.beds || []).map((bed) => (
                <div
                  key={bed.id}
                  className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition ${
                    bed.status === 'Occupied'
                      ? 'border-emerald-200 bg-emerald-50/30'
                      : bed.status === 'Maintenance'
                      ? 'border-amber-200 bg-amber-50/30'
                      : 'border-slate-200 bg-slate-50/70 hover:bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">Bed {bed.bedNumber}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          bed.status === 'Occupied'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : bed.status === 'Maintenance'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}
                      >
                        {bed.status}
                      </span>
                    </div>
                    {bed.resident ? (
                      <p className="text-slate-600 text-[11px] mt-0.5">
                        Occupied by <span className="font-semibold text-slate-800">{bed.resident.name}</span>
                      </p>
                    ) : (
                      <p className="text-slate-500 text-[11px] mt-0.5">Vacant &bull; ₹{bed.rent.toLocaleString()}/mo</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {bed.status === 'Occupied' ? (
                      <span className="text-[10px] text-slate-400 font-medium italic bg-slate-100 px-2 py-1 rounded-lg">
                        Resident Active &bull; Checkout to vacate
                      </span>
                    ) : bed.status === 'Maintenance' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleBedStatus(managingBedsRoom, bed, 'AVAILABLE')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-xs flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Restore to Available</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleBedStatus(managingBedsRoom, bed, 'MAINTENANCE')}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-bold text-[11px] transition"
                        >
                          Maintenance
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleBedStatus(managingBedsRoom, bed, 'BLOCKED')}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] transition"
                        >
                          Block
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}

              {/* Add bed if capacity allows */}
              {(managingBedsRoom.beds?.length || 0) < managingBedsRoom.totalBeds && (
                <button
                  type="button"
                  onClick={() => {
                    const r = managingBedsRoom;
                    setManagingBedsRoom(null);
                    setAddingBedToRoom(r);
                  }}
                  className="w-full py-3 border-2 border-dashed border-slate-200 rounded-2xl text-center text-blue-600 font-bold text-xs hover:border-blue-400 hover:bg-blue-50/50 transition flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Another Bed to Room {managingBedsRoom.roomNumber}</span>
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setManagingBedsRoom(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: MARK FOR MAINTENANCE ================= */}
      {maintenanceModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          onClick={() => setMaintenanceModal(null)}
        >
          <div
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
                  <Wrench className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">Mark for Maintenance</h3>
                  <p className="text-xs text-slate-500">Room {maintenanceModal.room.roomNumber}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMaintenanceModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleMaintenanceSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Maintenance Scope *</label>
                <select
                  value={maintenanceModal.bedId || 'room'}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMaintenanceModal({
                      ...maintenanceModal,
                      bedId: val === 'room' ? undefined : val,
                    });
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium"
                >
                  <option value="room">Entire Room ({maintenanceModal.room.roomNumber})</option>
                  {(maintenanceModal.room.beds || []).map((b) => (
                    <option key={b.id} value={b.id}>
                      Bed {b.bedNumber} ({b.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Quick Presets &amp; Reason *</label>
                {/* Preset Chips */}
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {[
                    'AC Cooling / Leakage Issue',
                    'Geyser & Plumbing Repair',
                    'Deep Cleaning & Sanitization',
                    'Electrical & Light Fix',
                    'Pest Control Service',
                    'Carpentry & Bed Fix',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setMaintenanceForm((prev) => ({ ...prev, reason: preset }))
                      }
                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition ${
                        maintenanceForm.reason === preset
                          ? 'bg-amber-100 text-amber-900 border-amber-300 font-bold'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-200'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <textarea
                  required
                  rows={2}
                  value={maintenanceForm.reason}
                  onChange={(e) =>
                    setMaintenanceForm({ ...maintenanceForm, reason: e.target.value })
                  }
                  placeholder="e.g. AC cooling unit leak, bathroom plumbing repair, wall paint..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={maintenanceForm.startDate}
                    onChange={(e) =>
                      setMaintenanceForm({ ...maintenanceForm, startDate: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Expected End Date</label>
                  <input
                    type="date"
                    value={maintenanceForm.endDate}
                    onChange={(e) =>
                      setMaintenanceForm({ ...maintenanceForm, endDate: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Additional Notes</label>
                <input
                  type="text"
                  value={maintenanceForm.notes}
                  onChange={(e) =>
                    setMaintenanceForm({ ...maintenanceForm, notes: e.target.value })
                  }
                  placeholder="Technician contact, vendor name, or entry instructions"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>

              {actionError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{actionError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setMaintenanceModal(null)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-700 font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-xs disabled:opacity-60 flex items-center gap-2 transition"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmitting ? 'Updating...' : 'Confirm Maintenance'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: RESTORE AVAILABILITY ================= */}
      {restoreModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          onClick={() => setRestoreModal(null)}
        >
          <div
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 text-base">Restore Room to Available</h3>
                <p className="text-xs text-slate-500">
                  Room {restoreModal.room.roomNumber}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              This will mark Room <span className="font-bold text-slate-900">{restoreModal.room.roomNumber}</span> as active and ready for resident bookings. Any unallocated beds will be restored to vacant availability immediately.
            </p>

            {actionError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{actionError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRestoreModal(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-slate-700 font-bold hover:bg-slate-50 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleRestoreSubmit(restoreModal.room, restoreModal.bedId)}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs text-xs disabled:opacity-60 flex items-center gap-2 transition"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isSubmitting ? 'Restoring...' : 'Restore Room'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: DELETE OR ARCHIVE ROOM ================= */}
      {deleteArchiveModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          onClick={() => setDeleteArchiveModal(null)}
        >
          <div
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 text-base">Delete or Archive Room</h3>
                <p className="text-xs text-slate-500">Room {deleteArchiveModal.roomNumber}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 space-y-2 leading-relaxed">
              <div className="flex items-center gap-2 font-bold text-amber-800">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                <span>ApnaSpace Data Architecture Protection</span>
              </div>
              <p className="text-[11px] text-amber-800/90 leading-normal">
                In accordance with property accounting standards: If this room has historical resident allocations or issued invoices, it will be <strong>safely archived</strong> (marked Inactive) to protect your financial and stay records.
              </p>
              <p className="text-[11px] text-amber-800/90 leading-normal">
                If it is a new room with no historical records, it will be permanently deleted.
              </p>
            </div>

            {deleteArchiveModal.occupiedBeds > 0 && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>This room currently has {deleteArchiveModal.occupiedBeds} occupied bed(s). You must complete resident checkouts before archiving or deleting.</span>
              </div>
            )}

            {actionError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{actionError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteArchiveModal(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-slate-700 font-bold hover:bg-slate-50 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting || deleteArchiveModal.occupiedBeds > 0}
                onClick={() => handleDeleteOrArchiveSubmit(deleteArchiveModal)}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-xs text-xs disabled:opacity-50 flex items-center gap-2 transition"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isSubmitting ? 'Processing...' : 'Confirm Delete / Archive'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
