'use client';

import { useEffect, useState, useCallback, use } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ExternalLink,
  MapPin,
  Calendar,
  Home,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type TenantDetail = {
  id: string;
  name: string;
  slug: string;
  city: string;
  state: string;
  status: 'Active' | 'Pending' | 'Suspended';
  joinedDate: string;
  plan: string;
  monthlyRevenue: string;
  propertiesCount: number;
  residentsCount: number;
  contactPerson: {
    name: string;
    email: string;
    phone: string;
    address: string;
    website: string;
  };
  properties: Array<{
    id: string;
    name: string;
    location: string;
    type: string;
    beds: number;
    occupancy: string;
    status: 'Active' | 'Pending';
  }>;
};

const DEFAULT_TENANT_DETAIL: TenantDetail = {
  id: 'tenant-1',
  name: 'Sunrise Stays',
  slug: 'sunrise-stays',
  city: 'Bengaluru',
  state: 'Karnataka',
  status: 'Active',
  joinedDate: '12 Oct 2026',
  plan: 'Pro',
  monthlyRevenue: '₹4.2L',
  propertiesCount: 5,
  residentsCount: 186,
  contactPerson: {
    name: 'Rahul Sharma',
    email: 'rahul@sunrisestays.com',
    phone: '+91 98765 43210',
    address: 'HSR Layout, Bengaluru, KA',
    website: 'https://sunrisestays.com',
  },
  properties: [
    {
      id: 'prop-1',
      name: 'Sunrise PG',
      location: 'HSR Layout',
      type: 'PG',
      beds: 48,
      occupancy: '92%',
      status: 'Active',
    },
    {
      id: 'prop-2',
      name: 'Green Valley',
      location: 'Koramangala',
      type: 'Hostel',
      beds: 120,
      occupancy: '85%',
      status: 'Active',
    },
    {
      id: 'prop-3',
      name: 'Elite CoLiving',
      location: 'Whitefield',
      type: 'Co-Living',
      beds: 88,
      occupancy: '78%',
      status: 'Active',
    },
    {
      id: 'prop-4',
      name: 'Sunrise Luxury Suites',
      location: 'Indiranagar',
      type: 'Co-Living',
      beds: 64,
      occupancy: '90%',
      status: 'Active',
    },
    {
      id: 'prop-5',
      name: 'Sunrise Student House',
      location: 'BTM Layout',
      type: 'Hostel',
      beds: 100,
      occupancy: '95%',
      status: 'Active',
    },
  ],
};

export default function TenantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [tenant, setTenant] = useState<TenantDetail>(DEFAULT_TENANT_DETAIL);
  const [activeTab, setActiveTab] = useState<'overview' | 'properties' | 'subscriptions' | 'payments' | 'users' | 'settings'>('overview');
  const [actionsOpen, setActionsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const token = () => (typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') ?? undefined : undefined);

  const fetchTenant = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiFetch<any>(`/platform/tenants/${id}`, { token: token() });
      if (res.success && res.data) {
        const d = res.data;
        setTenant({
          id: d.id,
          name: d.name || 'Sunrise Stays',
          slug: d.slug || 'sunrise-stays',
          city: d.publicProfile?.city || 'Bengaluru',
          state: 'Karnataka',
          status: d.status === 'ACTIVE' ? 'Active' : d.status === 'SUSPENDED' ? 'Suspended' : 'Pending',
          joinedDate: d.createdAt ? new Date(d.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '12 Oct 2026',
          plan: 'Pro',
          monthlyRevenue: '₹4.2L',
          propertiesCount: d.counts?.properties || 5,
          residentsCount: d.counts?.residents || 186,
          contactPerson: {
            name: d.owner?.fullName || 'Rahul Sharma',
            email: d.owner?.email || 'rahul@sunrisestays.com',
            phone: d.owner?.mobile || '+91 98765 43210',
            address: 'HSR Layout, Bengaluru, KA',
            website: `https://${d.slug || 'sunrisestays'}.com`,
          },
          properties: DEFAULT_TENANT_DETAIL.properties,
        });
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTenant();
  }, [fetchTenant]);

  return (
    <div className="space-y-6">
      {/* Back button */}
      <div>
        <Link
          href="/admin/pgs"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Tenants</span>
        </Link>
      </div>

      {/* Tenant Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Thumbnail */}
            <div className="w-14 h-14 md:w-16 md:h-16 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white font-bold text-xl flex items-center justify-center shadow-sm shrink-0">
              {tenant.name.substring(0, 2).toUpperCase()}
            </div>

            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl md:text-2xl font-bold text-slate-900">{tenant.name}</h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-600 border border-emerald-200/50">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {tenant.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1 flex-wrap">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{tenant.city}, {tenant.state}</span>
                <span className="text-slate-300">•</span>
                <Calendar className="w-3.5 h-3.5 text-slate-400 ml-1" />
                <span>Joined: {tenant.joinedDate}</span>
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 relative">
            <button
              type="button"
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
            >
              Edit
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setActionsOpen(!actionsOpen)}
                className="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium flex items-center gap-1.5 shadow-xs transition"
              >
                <span>Actions</span>
                <span className="text-[10px]">▼</span>
              </button>

              {actionsOpen && (
                <div className="absolute right-0 top-10 z-20 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 text-xs">
                  <Link
                    href={`/pg/${tenant.slug}`}
                    target="_blank"
                    className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    <span>View Public Page</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setTenant(prev => ({ ...prev, status: prev.status === 'Active' ? 'Suspended' : 'Active' }));
                      setActionsOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 text-left"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                    <span>{tenant.status === 'Active' ? 'Suspend Account' : 'Activate Account'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto border-t border-slate-100 mt-6 pt-4 text-xs">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'properties', label: `Properties (${tenant.propertiesCount})` },
            { id: 'subscriptions', label: 'Subscriptions' },
            { id: 'payments', label: 'Payments' },
            { id: 'users', label: 'Users' },
            { id: 'settings', label: 'Settings' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 font-medium rounded-lg transition whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-blue-50 text-blue-600 font-semibold border-b-2 border-blue-600'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab: Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* 4 Overview Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-2xl md:text-3xl font-bold text-slate-900 block">{tenant.propertiesCount}</span>
              <span className="text-xs text-slate-500 font-medium mt-1 block">Properties</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-2xl md:text-3xl font-bold text-slate-900 block">{tenant.residentsCount}</span>
              <span className="text-xs text-slate-500 font-medium mt-1 block">Residents</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-2xl md:text-3xl font-bold text-slate-900 block">{tenant.monthlyRevenue}</span>
              <span className="text-xs text-slate-500 font-medium mt-1 block">Monthly Revenue</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-2xl md:text-3xl font-bold text-blue-600 block">{tenant.plan}</span>
              <span className="text-xs text-slate-500 font-medium mt-1 block">Current Plan</span>
            </div>
          </div>

          {/* Contact Person & Recent Properties Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Contact Card */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Contact Person</h3>
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-[11px] text-slate-400 block font-medium">Contact Person</span>
                  <span className="font-semibold text-slate-800 text-sm">{tenant.contactPerson.name}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div>
                    <span className="text-[11px] text-slate-400 block font-medium">Email</span>
                    <a href={`mailto:${tenant.contactPerson.email}`} className="text-blue-600 hover:underline font-medium">
                      {tenant.contactPerson.email}
                    </a>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block font-medium">Phone</span>
                    <span className="text-slate-700 font-medium">{tenant.contactPerson.phone}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div>
                    <span className="text-[11px] text-slate-400 block font-medium">Website</span>
                    <a href={tenant.contactPerson.website} target="_blank" className="text-blue-600 hover:underline font-medium flex items-center gap-1">
                      <span>{tenant.contactPerson.website}</span>
                    </a>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block font-medium">Address</span>
                    <span className="text-slate-700 font-medium">{tenant.contactPerson.address}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Properties */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Recent Properties</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('properties')}
                  className="text-xs text-blue-600 hover:underline font-medium"
                >
                  View All
                </button>
              </div>

              <div className="space-y-3">
                {tenant.properties.slice(0, 3).map((prop) => (
                  <div
                    key={prop.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Home className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-slate-900">{prop.name}</h4>
                        <p className="text-[11px] text-slate-400">{prop.location} • {prop.type}</p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {prop.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Properties */}
      {activeTab === 'properties' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">All Properties ({tenant.properties.length})</h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-100 text-[11px] text-slate-500 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Property</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4 text-center">Beds</th>
                <th className="py-3 px-4 text-center">Occupancy</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tenant.properties.map((prop) => (
                <tr key={prop.id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3 px-4 font-semibold text-slate-900">{prop.name}</td>
                  <td className="py-3 px-4 text-slate-600">{prop.type}</td>
                  <td className="py-3 px-4 text-slate-600">{prop.location}</td>
                  <td className="py-3 px-4 text-center font-medium text-slate-800">{prop.beds}</td>
                  <td className="py-3 px-4 text-center font-medium text-blue-600">{prop.occupancy}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {prop.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab: Subscriptions */}
      {activeTab === 'subscriptions' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Current Subscription Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-slate-400 block text-[11px]">Plan Name</span>
              <span className="text-lg font-bold text-blue-600 block mt-1">Pro Plan</span>
              <span className="text-slate-500 text-[11px]">₹49,999 / year billed annually</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-slate-400 block text-[11px]">Period</span>
              <span className="text-sm font-semibold text-slate-800 block mt-1">01 Oct 2026 – 01 Oct 2027</span>
              <span className="text-emerald-600 text-[11px] font-medium">350 days remaining</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-slate-400 block text-[11px]">Payment Status</span>
              <span className="text-sm font-semibold text-emerald-600 block mt-1">Paid • Active</span>
              <span className="text-slate-500 text-[11px]">Auto-renewal enabled</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Payments */}
      {activeTab === 'payments' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Payment History</h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-100 text-[11px] text-slate-500 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="hover:bg-slate-50/70">
                <td className="py-3 px-4 font-mono text-[11px] text-slate-500">01 Oct 2026</td>
                <td className="py-3 px-4 font-medium text-slate-800">Annual Pro Plan Subscription</td>
                <td className="py-3 px-4 font-semibold text-slate-900">₹49,999</td>
                <td className="py-3 px-4 text-slate-500">UPI / Razorpay</td>
                <td className="py-3 px-4 text-emerald-600 font-semibold">Paid</td>
              </tr>
              <tr className="hover:bg-slate-50/70">
                <td className="py-3 px-4 font-mono text-[11px] text-slate-500">15 Sep 2026</td>
                <td className="py-3 px-4 font-medium text-slate-800">Platform Convenience Commission</td>
                <td className="py-3 px-4 font-semibold text-slate-900">₹4,200</td>
                <td className="py-3 px-4 text-slate-500">Bank Transfer</td>
                <td className="py-3 px-4 text-emerald-600 font-semibold">Settled</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Tab: Users */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Admin & Staff Users (3)</h3>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-100">
              <div>
                <span className="font-semibold text-slate-900 block">{tenant.contactPerson.name}</span>
                <span className="text-slate-400 text-[11px]">{tenant.contactPerson.email}</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700">Owner</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-100">
              <div>
                <span className="font-semibold text-slate-900 block">Kiran Patel</span>
                <span className="text-slate-400 text-[11px]">kiran@sunrisestays.com</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">Property Manager</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Settings */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4 max-w-xl text-xs">
          <h3 className="text-sm font-bold text-slate-900">Tenant Account Settings</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-slate-500 font-medium mb-1">Tenant ID</label>
              <input type="text" readOnly value={tenant.id} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 font-mono text-[11px]" />
            </div>
            <div>
              <label className="block text-slate-500 font-medium mb-1">Custom Slug</label>
              <input type="text" readOnly value={tenant.slug} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 font-mono text-[11px]" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
