'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import {
  Bed,
  Building2,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  LogIn,
  LogOut,
  UserPlus,
  Wrench,
  Search,
  Filter,
  ChevronRight,
  Plus,
  X,
  Check,
} from 'lucide-react';

export default function ManagerDashboardPage() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'occupancy' | 'checkin' | 'maintenance'>('dashboard');

  // Check-in wizard state
  const [wizardStep, setWizardStep] = useState(1);
  const [checkinData, setCheckinData] = useState({
    name: 'Rahul Sharma',
    phone: '+91 98765 43210',
    room: 'Room 101',
    bed: 'B1',
  });
  const [checkinSuccess, setCheckinSuccess] = useState(false);

  // Maintenance state
  const [maintFilter, setMaintFilter] = useState<'All' | 'Open' | 'Resolved'>('All');
  const [maintModalOpen, setMaintModalOpen] = useState(false);
  const [tickets, setTickets] = useState([
    { id: 't-1', title: 'AC not working', room: 'Room 101', priority: 'High', status: 'Open' },
    { id: 't-2', title: 'Cleaning required', room: 'Room 203', priority: 'Medium', status: 'In Progress' },
    { id: 't-3', title: 'Light not working', room: 'Room 301', priority: 'Low', status: 'Resolved' },
    { id: 't-4', title: 'Geyser issue', room: 'Room 102', priority: 'High', status: 'Open' },
  ]);

  useEffect(() => {
    apiFetch<{ success: boolean; data: Array<{ id: string; title: string; description: string; status: string }> }>(
      '/operations/maintenance',
    )
      .then((res) => {
        if (res.success && Array.isArray(res.data?.data) && res.data.data.length > 0) {
          setTickets(
            res.data.data.map((m) => ({
              id: m.id,
              title: m.title,
              room: m.description,
              priority: 'Medium',
              status: m.status === 'RESOLVED' ? 'Resolved' : m.status === 'IN_PROGRESS' ? 'In Progress' : 'Open',
            })),
          );
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Manager Operations Header */}
      <div className="rounded-2xl bg-white border border-surface-border p-5 sm:p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/80 text-[11px] font-semibold text-emerald-700 mb-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-status-available" />
              <span>Front Desk Operations</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">Manager Dashboard</h1>
            <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
              Daily check-ins, room occupancy, and maintenance tickets
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('checkin')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-brand hover:bg-brand-dark text-white text-xs font-semibold shadow-subtle transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Quick Check-in</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('maintenance')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-white hover:bg-surface border border-surface-border text-xs font-semibold text-ink transition"
            >
              <Wrench className="w-3.5 h-3.5 text-ink-muted" />
              <span>Tickets ({tickets.filter((t) => t.status !== 'Resolved').length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Top Sub-Tabs (Manager Portal Sections) */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white border border-surface-border shadow-subtle text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className={`px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'dashboard'
              ? 'bg-brand text-white shadow-subtle'
              : 'text-ink-muted hover:text-ink hover:bg-surface'
          }`}
        >
          Dashboard
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('occupancy')}
          className={`px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'occupancy'
              ? 'bg-brand text-white shadow-subtle'
              : 'text-ink-muted hover:text-ink hover:bg-surface'
          }`}
        >
          Room Occupancy
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('checkin')}
          className={`px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'checkin'
              ? 'bg-brand text-white shadow-subtle'
              : 'text-ink-muted hover:text-ink hover:bg-surface'
          }`}
        >
          Check-in Resident
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('maintenance')}
          className={`px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'maintenance'
              ? 'bg-brand text-white shadow-subtle'
              : 'text-ink-muted hover:text-ink hover:bg-surface'
          }`}
        >
          Maintenance
        </button>
      </div>

      {/* 1. MANAGER DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6 animate-fade-up">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-surface-border/90 shadow-card hover:-translate-y-0.5 hover:shadow-card-hover transition-all duration-200 flex items-start justify-between gap-3">
              <div>
                <span className="text-xs text-ink-muted font-semibold block">Total Rooms</span>
                <span className="text-2xl sm:text-[26px] font-extrabold text-ink tabular-nums mt-1 block">48</span>
                <span className="text-[11px] text-ink-light mt-1 block">Across 4 floors</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-600 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-surface-border/90 shadow-card hover:-translate-y-0.5 hover:shadow-card-hover transition-all duration-200 flex items-start justify-between gap-3">
              <div>
                <span className="text-xs text-ink-muted font-semibold block">Residents</span>
                <span className="text-2xl sm:text-[26px] font-extrabold text-ink tabular-nums mt-1 block">186</span>
                <span className="text-[11px] text-ink-light mt-1 block">Active stays</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200/70 text-sky-600 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-surface-border/90 shadow-card hover:-translate-y-0.5 hover:shadow-card-hover transition-all duration-200 flex items-start justify-between gap-3">
              <div>
                <span className="text-xs text-ink-muted font-semibold block">Occupancy</span>
                <span className="text-2xl sm:text-[26px] font-extrabold text-emerald-600 tabular-nums mt-1 block">92%</span>
                <span className="text-[11px] text-ink-light mt-1 block">High demand</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-surface-border/90 shadow-card hover:-translate-y-0.5 hover:shadow-card-hover transition-all duration-200 flex items-start justify-between gap-3">
              <div>
                <span className="text-xs text-ink-muted font-semibold block">Available</span>
                <span className="text-2xl sm:text-[26px] font-extrabold text-brand tabular-nums mt-1 block">18</span>
                <span className="text-[11px] text-ink-light mt-1 block">Beds ready today</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-brand-light border border-brand-100 text-brand flex items-center justify-center shrink-0">
                <Bed className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Quick Action Grid */}
          <div className="bg-white p-5 rounded-2xl border border-surface-border/90 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">Quick Actions</h3>
              <span className="text-[11px] text-ink-light">Front desk shortcuts</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('checkin')}
                className="p-3 rounded-xl border border-slate-100 hover:border-blue-200 bg-slate-50 hover:bg-blue-50/50 text-left transition flex items-center gap-2.5"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                  <LogIn className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Check-in</span>
                  <span className="text-[10px] text-slate-500">New Resident</span>
                </div>
              </button>

              <Link
                href="/manager/checkouts"
                className="p-3 rounded-xl border border-slate-100 hover:border-amber-200 bg-slate-50 hover:bg-amber-50/50 text-left transition flex items-center gap-2.5"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                  <LogOut className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Check-out</span>
                  <span className="text-[10px] text-slate-500">Move-out audit</span>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => setActiveTab('checkin')}
                className="p-3 rounded-xl border border-slate-100 hover:border-blue-200 bg-slate-50 hover:bg-blue-50/50 text-left transition flex items-center gap-2.5"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Add Resident</span>
                  <span className="text-[10px] text-slate-500">Fast allocation</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('maintenance')}
                className="p-3 rounded-xl border border-slate-100 hover:border-rose-200 bg-slate-50 hover:bg-rose-50/50 text-left transition flex items-center gap-2.5"
              >
                <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <Wrench className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Maintenance</span>
                  <span className="text-[10px] text-slate-500">4 open tickets</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. ROOM OCCUPANCY (MOBILE) */}
      {activeTab === 'occupancy' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Room Occupancy</h2>
              <p className="text-xs text-slate-500">Floor 1 • 12 Rooms</p>
            </div>
            {/* Status Legend */}
            <div className="flex items-center gap-2 text-[10px] text-slate-500 font-medium">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Available</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <span>Occupied</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>Maint.</span>
              </span>
            </div>
          </div>

          {/* Room Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Room 101 */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs text-slate-900">Room 101</h4>
                <span className="text-[10px] font-semibold text-slate-400">2 Sharing</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 font-semibold flex items-center justify-between">
                  <span>B1</span>
                  <span className="text-[10px] font-medium bg-blue-100 px-1.5 py-0.5 rounded">Occupied</span>
                </div>
                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 font-semibold flex items-center justify-between">
                  <span>B2</span>
                  <span className="text-[10px] font-medium bg-blue-100 px-1.5 py-0.5 rounded">Occupied</span>
                </div>
              </div>
            </div>

            {/* Room 102 */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs text-slate-900">Room 102</h4>
                <span className="text-[10px] font-semibold text-slate-400">2 Sharing</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold flex items-center justify-between">
                  <span>B1</span>
                  <span className="text-[10px] font-medium bg-emerald-100 px-1.5 py-0.5 rounded">Vacant</span>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold flex items-center justify-between">
                  <span>B2</span>
                  <span className="text-[10px] font-medium bg-emerald-100 px-1.5 py-0.5 rounded">Vacant</span>
                </div>
              </div>
            </div>

            {/* Room 201 */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs text-slate-900">Room 201</h4>
                <span className="text-[10px] font-semibold text-slate-400">3 Sharing</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 font-semibold flex items-center justify-between">
                  <span>B1</span>
                  <span className="text-[9px] font-medium bg-blue-100 px-1 py-0.5 rounded">Occ.</span>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold flex items-center justify-between">
                  <span>B2</span>
                  <span className="text-[9px] font-medium bg-emerald-100 px-1 py-0.5 rounded">Vac.</span>
                </div>
                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 font-semibold flex items-center justify-between">
                  <span>B3</span>
                  <span className="text-[9px] font-medium bg-blue-100 px-1 py-0.5 rounded">Occ.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. CHECK-IN RESIDENT (MOBILE WIZARD) */}
      {activeTab === 'checkin' && (
        <div className="space-y-4 animate-in fade-in duration-200 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Check-in Resident</h2>
            <p className="text-xs text-slate-500">Allocate room, verify mobile, and activate access</p>
          </div>

          {/* Stepper Header (1 -> 2 -> 3) */}
          <div className="flex items-center justify-between pt-2 pb-1 text-xs font-semibold border-b border-slate-100">
            <span className={wizardStep === 1 ? 'text-blue-600 font-bold' : 'text-slate-400'}>
              1. Resident Details
            </span>
            <span className="text-slate-300">→</span>
            <span className={wizardStep === 2 ? 'text-blue-600 font-bold' : 'text-slate-400'}>
              2. Room &amp; Bed
            </span>
            <span className="text-slate-300">→</span>
            <span className={wizardStep === 3 ? 'text-blue-600 font-bold' : 'text-slate-400'}>
              3. Review
            </span>
          </div>

          {checkinSuccess ? (
            <div className="text-center py-6 space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <Check className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Resident Successfully Checked In!</h3>
              <p className="text-xs text-slate-500">
                {checkinData.name} allocated to {checkinData.room} ({checkinData.bed}). Welcome message sent.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCheckinSuccess(false);
                  setWizardStep(1);
                  setActiveTab('dashboard');
                }}
                className="mt-3 px-5 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold"
              >
                Done
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (wizardStep < 3) {
                  setWizardStep(wizardStep + 1);
                } else {
                  setCheckinSuccess(true);
                }
              }}
              className="space-y-3.5 text-xs pt-2"
            >
              {wizardStep === 1 && (
                <>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={checkinData.name}
                      onChange={(e) => setCheckinData({ ...checkinData, name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Mobile Number</label>
                    <input
                      type="tel"
                      required
                      value={checkinData.phone}
                      onChange={(e) => setCheckinData({ ...checkinData, phone: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </>
              )}

              {wizardStep === 2 && (
                <>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Select Room</label>
                    <select
                      value={checkinData.room}
                      onChange={(e) => setCheckinData({ ...checkinData, room: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                    >
                      <option value="Room 101">Room 101 (Floor 1)</option>
                      <option value="Room 102">Room 102 (Floor 1)</option>
                      <option value="Room 201">Room 201 (Floor 2)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Select Bed</label>
                    <select
                      value={checkinData.bed}
                      onChange={(e) => setCheckinData({ ...checkinData, bed: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                    >
                      <option value="B1">Bed B1 (Vacant)</option>
                      <option value="B2">Bed B2 (Vacant)</option>
                    </select>
                  </div>
                </>
              )}

              {wizardStep === 3 && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Resident:</span>
                    <strong className="text-slate-900">{checkinData.name}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Mobile:</span>
                    <strong className="text-slate-900">{checkinData.phone}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Allocation:</span>
                    <strong className="text-blue-600">{checkinData.room} • {checkinData.bed}</strong>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md shadow-blue-500/20 transition cursor-pointer mt-2"
              >
                {wizardStep < 3 ? 'Next' : 'Complete Check-in'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* 4. MAINTENANCE (MOBILE) */}
      {activeTab === 'maintenance' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Maintenance</h2>
            <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-lg text-xs font-semibold">
              {(['All', 'Open', 'Resolved'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setMaintFilter(f)}
                  className={`px-2.5 py-1 rounded-md transition ${
                    maintFilter === f ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {tickets
              .filter((t) => (maintFilter === 'All' ? true : maintFilter === 'Open' ? t.status !== 'Resolved' : t.status === 'Resolved'))
              .map((t) => (
                <div key={t.id} className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        t.priority === 'High'
                          ? 'bg-rose-50 text-rose-600'
                          : t.priority === 'Medium'
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-emerald-50 text-emerald-600'
                      }`}
                    >
                      <Wrench className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-slate-900">{t.title}</h4>
                      <p className="text-[11px] text-slate-400">
                        {t.room} • <span className="font-medium text-slate-600">{t.priority}</span>
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      t.status === 'Open'
                        ? 'bg-rose-50 text-rose-600 border border-rose-200'
                        : t.status === 'In Progress'
                        ? 'bg-amber-50 text-amber-600 border border-amber-200'
                        : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
              ))}
          </div>

          <button
            type="button"
            onClick={() => setMaintModalOpen(true)}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Raise Request</span>
          </button>
        </div>
      )}

      {/* New Maintenance Ticket Modal */}
      {maintModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-5 w-full max-w-sm space-y-3 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-sm text-slate-900">New Maintenance Ticket</h3>
              <button onClick={() => setMaintModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-slate-700 font-medium mb-1">Issue Title</label>
              <input
                type="text"
                placeholder="e.g. Geyser leakage"
                id="new-maint-title"
                className="w-full px-3 py-2 bg-slate-50 border rounded-xl"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-medium mb-1">Room Number</label>
              <input
                type="text"
                placeholder="e.g. Room 204"
                id="new-maint-room"
                className="w-full px-3 py-2 bg-slate-50 border rounded-xl"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const titleInput = (document.getElementById('new-maint-title') as HTMLInputElement)?.value;
                const roomInput = (document.getElementById('new-maint-room') as HTMLInputElement)?.value;
                if (titleInput) {
                  setTickets([
                    { id: `t-${Date.now()}`, title: titleInput, room: roomInput || 'Room 101', priority: 'Medium', status: 'Open' },
                    ...tickets,
                  ]);
                }
                setMaintModalOpen(false);
              }}
              className="w-full py-2.5 bg-blue-600 text-white rounded-xl font-bold"
            >
              Submit Ticket
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
