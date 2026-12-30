'use client';

import { useEffect, useState, useMemo } from 'react';
import { apiFetch } from '@/lib/api';
import {
  Search,
  Plus,
  Home,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  X,
  ExternalLink,
  Building2,
  CheckCircle2,
  Eye,
} from 'lucide-react';

type PropertyItem = {
  id: string;
  name: string;
  city: string;
  type: 'PG' | 'Hostel' | 'Co-Living';
  beds: number;
  occupancy: number; // percentage
  status: 'Published' | 'Pending' | 'Draft';
  operator: string;
};

const DEFAULT_PROPERTIES: PropertyItem[] = [
  {
    id: 'prop-1',
    name: 'Sunrise PG',
    city: 'Bengaluru',
    type: 'PG',
    beds: 48,
    occupancy: 92,
    status: 'Published',
    operator: 'Sunrise Stays',
  },
  {
    id: 'prop-2',
    name: 'Green Valley',
    city: 'Hyderabad',
    type: 'Hostel',
    beds: 120,
    occupancy: 85,
    status: 'Published',
    operator: 'UrbanNest Living',
  },
  {
    id: 'prop-3',
    name: 'Elite CoLiving',
    city: 'Pune',
    type: 'Co-Living',
    beds: 88,
    occupancy: 78,
    status: 'Pending',
    operator: 'Campus Homes',
  },
  {
    id: 'prop-4',
    name: 'Urban Nest',
    city: 'Mumbai',
    type: 'PG',
    beds: 64,
    occupancy: 68,
    status: 'Published',
    operator: 'Metro PG Suites',
  },
  {
    id: 'prop-5',
    name: 'Maple Residency',
    city: 'Delhi NCR',
    type: 'Hostel',
    beds: 100,
    occupancy: 95,
    status: 'Published',
    operator: 'CoLive Spaces',
  },
  {
    id: 'prop-6',
    name: 'Royal Palms Co-Living',
    city: 'Bengaluru',
    type: 'Co-Living',
    beds: 72,
    occupancy: 88,
    status: 'Published',
    operator: 'Sunrise Stays',
  },
  {
    id: 'prop-7',
    name: 'Serene Student Haven',
    city: 'Chennai',
    type: 'Hostel',
    beds: 150,
    occupancy: 82,
    status: 'Published',
    operator: 'Serene Haven',
  },
  {
    id: 'prop-8',
    name: 'Koramangala Heights',
    city: 'Bengaluru',
    type: 'PG',
    beds: 56,
    occupancy: 90,
    status: 'Published',
    operator: 'Sunrise Stays',
  },
];

export default function AdminPropertiesPage() {
  const [properties, setProperties] = useState<PropertyItem[]>(DEFAULT_PROPERTIES);
  const [activeTab, setActiveTab] = useState<'All' | 'PG' | 'Hostel' | 'Co-Living'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [actionMenuOpen, setActionMenuOpen] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ success: boolean; data: Array<any> }>('/platform/properties').then((res) => {
      if (res.success && Array.isArray(res.data?.data) && res.data.data.length > 0) {
        setProperties(
          res.data.data.map((p: any) => ({
            id: p.id,
            name: p.name,
            city: p.city || 'Unknown',
            type: 'PG',
            beds: p.totalBeds ?? 0,
            occupancy: p.occupancyRate ?? 0,
            status: p.status === 'ACTIVE' ? 'Published' : 'Draft',
            operator: p.tenantName || 'Operator',
          }))
        );
      }
    }).catch(() => {});
  }, []);

  // New property form state
  const [formData, setFormData] = useState({
    name: '',
    city: 'Bengaluru',
    type: 'PG' as 'PG' | 'Hostel' | 'Co-Living',
    beds: 50,
    operator: 'Sunrise Stays',
  });

  const counts = useMemo(() => {
    return {
      all: 850,
      pg: 520,
      hostel: 210,
      coLiving: 120,
    };
  }, []);

  const filteredProperties = useMemo(() => {
    return properties.filter((item) => {
      if (activeTab !== 'All' && item.type !== activeTab) return false;
      if (selectedCity !== 'All' && item.city !== selectedCity) return false;
      if (selectedStatus !== 'All' && item.status !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q) ||
          item.operator.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [properties, activeTab, selectedCity, selectedStatus, searchQuery]);

  const handleAddProperty = (e: React.FormEvent) => {
    e.preventDefault();
    const newProp: PropertyItem = {
      id: `prop-${Date.now()}`,
      name: formData.name,
      city: formData.city,
      type: formData.type,
      beds: Number(formData.beds) || 40,
      occupancy: 0,
      status: 'Published',
      operator: formData.operator,
    };
    setProperties([newProp, ...properties]);
    setIsAddModalOpen(false);
    setFormData({
      name: '',
      city: 'Bengaluru',
      type: 'PG',
      beds: 50,
      operator: 'Sunrise Stays',
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Tabs Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Properties & Rooms</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage the complete inventory across all operator partners</p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Property</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('All')}
          className={`px-4 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap ${
            activeTab === 'All'
              ? 'bg-blue-600 text-white font-semibold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          All Properties ({counts.all})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('PG')}
          className={`px-4 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap ${
            activeTab === 'PG'
              ? 'bg-blue-600 text-white font-semibold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          PG ({counts.pg})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('Hostel')}
          className={`px-4 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap ${
            activeTab === 'Hostel'
              ? 'bg-blue-600 text-white font-semibold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Hostel ({counts.hostel})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('Co-Living')}
          className={`px-4 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap ${
            activeTab === 'Co-Living'
              ? 'bg-blue-600 text-white font-semibold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Co-Living ({counts.coLiving})
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2">
          {/* City Filter */}
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="All">All Cities</option>
            <option value="Bengaluru">Bengaluru</option>
            <option value="Hyderabad">Hyderabad</option>
            <option value="Pune">Pune</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Delhi NCR">Delhi NCR</option>
            <option value="Chennai">Chennai</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="All">All Status</option>
            <option value="Published">Published</option>
            <option value="Pending">Pending</option>
            <option value="Draft">Draft</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs min-h-[320px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4">Property</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-center">Beds</th>
                <th className="py-3 px-4 text-center">Occupancy</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredProperties.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No properties match your filter.
                  </td>
                </tr>
              ) : (
                filteredProperties.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4 text-center text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      <div className="flex items-center gap-2">
                        <span>{item.name}</span>
                      </div>
                      <span className="text-[11px] text-slate-400 block font-normal">{item.operator}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{item.city}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700">
                        {item.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-medium text-slate-800">{item.beds}</td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <span className="font-semibold text-slate-800">{item.occupancy}%</span>
                        <div className="w-12 bg-slate-100 rounded-full h-1.5 overflow-hidden hidden sm:block">
                          <div
                            className={`h-full rounded-full ${
                              item.occupancy > 80 ? 'bg-emerald-500' : 'bg-blue-500'
                            }`}
                            style={{ width: `${item.occupancy}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                          item.status === 'Published'
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-amber-50 text-amber-600'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.status === 'Published' ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                        />
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right relative">
                      <button
                        type="button"
                        onClick={() => setActionMenuOpen(actionMenuOpen === item.id ? null : item.id)}
                        className={`p-1 rounded-md transition ${
                          actionMenuOpen === item.id
                            ? 'text-blue-600 bg-blue-50'
                            : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                        }`}
                        title="More options"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {actionMenuOpen === item.id && (
                        <>
                          <div
                            className="fixed inset-0 z-20 cursor-default"
                            onClick={() => setActionMenuOpen(null)}
                          />
                          <div
                            className={`absolute right-4 z-30 w-44 bg-white border border-slate-200 rounded-xl shadow-xl py-1 text-left text-xs divide-y divide-slate-100 animate-in fade-in zoom-in-95 duration-100 ${
                              idx >= filteredProperties.length - 2 && filteredProperties.length > 2
                                ? 'bottom-8'
                                : 'top-9'
                            }`}
                          >
                            <div className="py-1">
                              <a
                                href={`/find-pg?city=${encodeURIComponent(item.city)}&search=${encodeURIComponent(item.name)}`}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => setActionMenuOpen(null)}
                                className="flex items-center gap-2.5 px-3 py-2 text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition"
                              >
                                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                                <span className="font-medium">Public Page</span>
                              </a>
                              <a
                                href={`/owner/rooms`}
                                onClick={() => setActionMenuOpen(null)}
                                className="flex items-center gap-2.5 px-3 py-2 text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition"
                              >
                                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                                <span className="font-medium">Manage Rooms</span>
                              </a>
                            </div>
                            <div className="py-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setProperties(prev =>
                                    prev.map(p =>
                                      p.id === item.id
                                        ? { ...p, status: p.status === 'Published' ? 'Pending' : 'Published' }
                                        : p
                                    )
                                  );
                                  setActionMenuOpen(null);
                                }}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 text-left font-medium transition ${
                                  item.status === 'Published'
                                    ? 'text-amber-600 hover:bg-amber-50'
                                    : 'text-emerald-600 hover:bg-emerald-50'
                                }`}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{item.status === 'Published' ? 'Set to Pending' : 'Publish Live'}</span>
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

        {/* Pagination */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {filteredProperties.length} of 850 properties</span>
          <div className="flex items-center gap-1">
            <button type="button" className="p-1.5 rounded border border-slate-200 bg-white text-slate-400 disabled:opacity-40" disabled>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button type="button" className="px-2.5 py-1 rounded bg-blue-600 text-white font-medium text-xs">1</button>
            <button type="button" className="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs">2</button>
            <button type="button" className="p-1.5 rounded border border-slate-200 bg-white text-slate-500 hover:bg-slate-50">
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Add Property Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Home className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">Add New Property</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddProperty} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Property Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Maple Residency"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">City *</label>
                  <select
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Pune">Pune</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Delhi NCR">Delhi NCR</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Type *</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="PG">PG</option>
                    <option value="Hostel">Hostel</option>
                    <option value="Co-Living">Co-Living</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Total Beds</label>
                  <input
                    type="number"
                    value={formData.beds}
                    onChange={(e) => setFormData({ ...formData, beds: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Operator</label>
                  <input
                    type="text"
                    value={formData.operator}
                    onChange={(e) => setFormData({ ...formData, operator: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-700 font-medium hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-xs"
                >
                  Save Property
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
