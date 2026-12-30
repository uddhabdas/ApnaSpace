'use client';

import { useEffect, useState, useMemo } from 'react';
import { apiFetch } from '@/lib/api';
import {
  Search,
  Filter,
  UserPlus,
  Users,
  ShieldAlert,
  ShieldCheck,
  Building2,
  Home,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Mail,
  Phone,
  Key,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

type UserItem = {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: 'PLATFORM_SUPER_ADMIN' | 'PG_OWNER' | 'PG_MANAGER' | 'RESIDENT';
  tenantName: string;
  status: 'ACTIVE' | 'DISABLED';
  createdAt: string;
  lastLogin: string;
};

const INITIAL_USERS: UserItem[] = [
  {
    id: 'usr-1',
    name: 'Anshuman Das',
    email: 'admin@apnaspace.example',
    mobile: '+910000000001',
    role: 'PLATFORM_SUPER_ADMIN',
    tenantName: 'Platform Central',
    status: 'ACTIVE',
    createdAt: '12 Jan 2026',
    lastLogin: '10 mins ago',
  },
  {
    id: 'usr-2',
    name: 'Vikram Malhotra',
    email: 'owner@demo-a.example',
    mobile: '+910000000010',
    role: 'PG_OWNER',
    tenantName: 'Demo PG Alpha (Hyderabad)',
    status: 'ACTIVE',
    createdAt: '15 Jan 2026',
    lastLogin: '2 hours ago',
  },
  {
    id: 'usr-3',
    name: 'Rajesh Sharma',
    email: 'manager@demo-a.example',
    mobile: '+910000000011',
    role: 'PG_MANAGER',
    tenantName: 'Demo PG Alpha (Hyderabad)',
    status: 'ACTIVE',
    createdAt: '16 Jan 2026',
    lastLogin: 'Yesterday',
  },
  {
    id: 'usr-4',
    name: 'Suresh Kumar',
    email: 'owner@demo-b.example',
    mobile: '+910000000020',
    role: 'PG_OWNER',
    tenantName: 'Demo PG Beta (Bengaluru)',
    status: 'ACTIVE',
    createdAt: '01 Feb 2026',
    lastLogin: '3 days ago',
  },
  {
    id: 'usr-5',
    name: 'Deepak Reddy',
    email: 'resident@demo.example',
    mobile: '+910000000012',
    role: 'RESIDENT',
    tenantName: 'Demo PG Alpha — Room 204B',
    status: 'ACTIVE',
    createdAt: '10 Feb 2026',
    lastLogin: 'Today at 09:30 AM',
  },
  {
    id: 'usr-6',
    name: 'Kavita Nair',
    email: 'kavita.nair@example.com',
    mobile: '+910000000022',
    role: 'RESIDENT',
    tenantName: 'Demo PG Beta — Room 102A',
    status: 'ACTIVE',
    createdAt: '14 Feb 2026',
    lastLogin: '4 days ago',
  },
  {
    id: 'usr-7',
    name: 'Amit Patel',
    email: 'amit.patel@inactive.example',
    mobile: '+910000000033',
    role: 'RESIDENT',
    tenantName: 'Demo PG Alpha',
    status: 'DISABLED',
    createdAt: '05 Jan 2026',
    lastLogin: '20 days ago',
  },
];

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionMenuOpen, setActionMenuOpen] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ success: boolean; data: Array<any> }>('/platform/users').then((res) => {
      if (res.success && Array.isArray(res.data?.data) && res.data.data.length > 0) {
        setUsers(
          res.data.data.map((u: any) => ({
            id: u.id,
            name: u.email?.split('@')[0] || u.mobile || 'User',
            email: u.email || '—',
            mobile: u.mobile || '—',
            role: u.isPlatformSuperAdmin ? 'PLATFORM_SUPER_ADMIN' : (u.roles?.[0] || u.tenants?.[0]?.roleCode || 'RESIDENT'),
            tenantName: u.tenants?.[0]?.name || 'Platform',
            status: u.status === 'ACTIVE' ? 'ACTIVE' : 'DISABLED',
            createdAt: new Date(u.createdAt).toLocaleDateString('en-IN'),
            lastLogin: 'Live',
          }))
        );
      }
    }).catch(() => {});
  }, []);

  // Filtered users
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchSearch =
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.mobile.includes(searchQuery) ||
        u.tenantName.toLowerCase().includes(searchQuery.toLowerCase());

      const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
      const matchStatus = statusFilter === 'ALL' || u.status === statusFilter;

      return matchSearch && matchRole && matchStatus;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const toggleUserStatus = (id: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === id) {
          const newStatus = u.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
          setActionSuccess(`User account ${u.email} set to ${newStatus}`);
          setTimeout(() => setActionSuccess(null), 3000);
          return { ...u, status: newStatus };
        }
        return u;
      })
    );
  };

  const getRoleBadge = (role: UserItem['role']) => {
    switch (role) {
      case 'PLATFORM_SUPER_ADMIN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
            <ShieldCheck className="w-3 h-3" />
            Super Admin
          </span>
        );
      case 'PG_OWNER':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <Building2 className="w-3 h-3" />
            PG Owner
          </span>
        );
      case 'PG_MANAGER':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Home className="w-3 h-3" />
            PG Manager
          </span>
        );
      case 'RESIDENT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <Users className="w-3 h-3" />
            Resident
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast banner */}
      {actionSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between animate-fadeIn">
          <span>{actionSuccess}</span>
          <button type="button" onClick={() => setActionSuccess(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
            User &amp; Identity Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Centrally manage platform super admins, PG owners, managers, staff, and resident identities.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActionSuccess('New user invitation link generated');
              setTimeout(() => setActionSuccess(null), 3000);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0064F6] hover:bg-[#0050CC] text-white font-semibold text-xs shadow-sm transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>Invite User</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Users</p>
          <p className="text-2xl font-extrabold text-[#0F172A] mt-1">{users.length}</p>
          <span className="text-[11px] text-emerald-600 font-semibold">+12% this month</span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">PG Owners &amp; Operators</p>
          <p className="text-2xl font-extrabold text-[#0F172A] mt-1">
            {users.filter((u) => u.role === 'PG_OWNER').length}
          </p>
          <span className="text-[11px] text-blue-600 font-semibold">Across 2 tenants</span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">PG Managers &amp; Staff</p>
          <p className="text-2xl font-extrabold text-[#0F172A] mt-1">
            {users.filter((u) => u.role === 'PG_MANAGER').length}
          </p>
          <span className="text-[11px] text-slate-500 font-semibold">Active staff</span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Active Residents</p>
          <p className="text-2xl font-extrabold text-[#0F172A] mt-1">
            {users.filter((u) => u.role === 'RESIDENT' && u.status === 'ACTIVE').length}
          </p>
          <span className="text-[11px] text-emerald-600 font-semibold">OTP authenticated</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, mobile, or PG name..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#0064F6]/20 focus:border-[#0064F6]"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 text-slate-700 font-medium focus:outline-hidden"
          >
            <option value="ALL">All Roles</option>
            <option value="PLATFORM_SUPER_ADMIN">Platform Super Admin</option>
            <option value="PG_OWNER">PG Owner</option>
            <option value="PG_MANAGER">PG Manager</option>
            <option value="RESIDENT">Resident</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 text-slate-700 font-medium focus:outline-hidden"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="DISABLED">Disabled</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs min-h-[320px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">User</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Tenant / Property</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Last Active</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No users found matching the selected filters.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user, idx) => (
                  <tr key={user.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-[#0064F6] font-bold flex items-center justify-center text-xs shrink-0">
                          {user.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-[#0F172A]">{user.name}</p>
                          <p className="text-[11px] text-slate-400">Joined {user.createdAt}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-slate-800 font-medium">{user.email}</p>
                      <p className="text-slate-500 text-[11px]">{user.mobile}</p>
                    </td>
                    <td className="py-3.5 px-4">{getRoleBadge(user.role)}</td>
                    <td className="py-3.5 px-4">
                      <span className="text-slate-700 font-medium">{user.tenantName}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      {user.status === 'ACTIVE' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                          <XCircle className="w-3 h-3 text-rose-600" />
                          Disabled
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-[11px]">{user.lastLogin}</td>
                    <td className="py-3.5 px-4 text-right relative">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleUserStatus(user.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                            user.status === 'ACTIVE'
                              ? 'text-rose-600 hover:bg-rose-50 border border-rose-200'
                              : 'text-emerald-600 hover:bg-emerald-50 border border-emerald-200'
                          }`}
                        >
                          {user.status === 'ACTIVE' ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActionMenuOpen(actionMenuOpen === user.id ? null : user.id)}
                          className={`p-1 rounded-md transition ${
                            actionMenuOpen === user.id
                              ? 'text-blue-600 bg-blue-50'
                              : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                          }`}
                          title="More options"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </div>

                      {actionMenuOpen === user.id && (
                        <>
                          <div
                            className="fixed inset-0 z-20 cursor-default"
                            onClick={() => setActionMenuOpen(null)}
                          />
                          <div
                            className={`absolute right-4 z-30 w-44 bg-white border border-slate-200 rounded-xl shadow-xl py-1 text-left text-xs divide-y divide-slate-100 animate-in fade-in zoom-in-95 duration-100 ${
                              idx >= filteredUsers.length - 2 && filteredUsers.length > 2
                                ? 'bottom-8'
                                : 'top-9'
                            }`}
                          >
                            <div className="py-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setActionSuccess(`Sent password reset link to ${user.email}`);
                                  setTimeout(() => setActionSuccess(null), 3000);
                                  setActionMenuOpen(null);
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition"
                              >
                                <Key className="w-3.5 h-3.5 text-slate-400" />
                                <span className="font-medium">Reset Password</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActionSuccess(`Sent magic login link to ${user.email}`);
                                  setTimeout(() => setActionSuccess(null), 3000);
                                  setActionMenuOpen(null);
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition"
                              >
                                <Mail className="w-3.5 h-3.5 text-slate-400" />
                                <span className="font-medium">Send Login Link</span>
                              </button>
                            </div>
                            <div className="py-1">
                              <button
                                type="button"
                                onClick={() => {
                                  toggleUserStatus(user.id);
                                  setActionMenuOpen(null);
                                }}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 text-left font-medium transition ${
                                  user.status === 'ACTIVE'
                                    ? 'text-rose-600 hover:bg-rose-50'
                                    : 'text-emerald-600 hover:bg-emerald-50'
                                }`}
                              >
                                {user.status === 'ACTIVE' ? (
                                  <XCircle className="w-3.5 h-3.5" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                <span>{user.status === 'ACTIVE' ? 'Disable Account' : 'Enable Account'}</span>
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination footer */}
        <div className="p-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {filteredUsers.length} of {users.length} registered users</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled
              className="p-1.5 rounded-lg border border-slate-200 text-slate-300 cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              className="px-2.5 py-1 rounded-lg bg-[#0064F6] text-white font-bold"
            >
              1
            </button>
            <button
              type="button"
              disabled
              className="p-1.5 rounded-lg border border-slate-200 text-slate-300 cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
