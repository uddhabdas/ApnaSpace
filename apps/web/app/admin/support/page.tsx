'use client';

import { useState, useMemo } from 'react';
import {
  LifeBuoy,
  Search,
  X,
  CreditCard,
  ShieldCheck,
} from 'lucide-react';

type SupportTicket = {
  id: string;
  ticketNumber: string;
  title: string;
  category: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Open' | 'In Progress' | 'Resolved';
  tenant: string;
  date: string;
};

const DEFAULT_TICKETS: SupportTicket[] = [
  {
    id: 't-1451',
    ticketNumber: '#1451',
    title: 'Payment Issue',
    category: 'Billing',
    priority: 'High',
    status: 'Open',
    tenant: 'Sunrise Stays',
    date: '17 Oct 2026',
  },
  {
    id: 't-1450',
    ticketNumber: '#1450',
    title: 'Property Listing',
    category: 'Catalog',
    priority: 'Medium',
    status: 'Open',
    tenant: 'UrbanNest Living',
    date: '16 Oct 2026',
  },
  {
    id: 't-1449',
    ticketNumber: '#1449',
    title: 'Tenant Verification',
    category: 'KYC',
    priority: 'Low',
    status: 'Resolved',
    tenant: 'Campus Homes',
    date: '15 Oct 2026',
  },
  {
    id: 't-1448',
    ticketNumber: '#1448',
    title: 'Subscription Renewal',
    category: 'Plan',
    priority: 'Medium',
    status: 'Resolved',
    tenant: 'Metro PG Suites',
    date: '14 Oct 2026',
  },
  {
    id: 't-1447',
    ticketNumber: '#1447',
    title: 'Webhook Integration Error',
    category: 'API',
    priority: 'High',
    status: 'In Progress',
    tenant: 'CoLive Spaces',
    date: '13 Oct 2026',
  },
];

export default function AdminSupportPage() {
  const [activeTab, setActiveTab] = useState<'All' | 'Open' | 'Resolved'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [tickets, setTickets] = useState<SupportTicket[]>(DEFAULT_TICKETS);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (activeTab === 'Open' && t.status === 'Resolved') return false;
      if (activeTab === 'Resolved' && t.status !== 'Resolved') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          t.ticketNumber.toLowerCase().includes(q) ||
          t.tenant.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tickets, activeTab, searchQuery]);

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Support Tickets</h1>
          <p className="text-xs text-slate-500">Platform assistance, tenant inquiries, and incident tracking</p>
        </div>

        <div className="flex items-center gap-2">
          {/* Tabs matching Section 6 Mobile */}
          <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl text-xs font-semibold">
            {(['All', 'Open', 'Resolved'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-lg transition ${
                  activeTab === tab
                    ? 'bg-blue-600 text-white font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search tickets by title, #ID, or tenant..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white"
          />
        </div>
      </div>

      {/* Tickets List (Mobile Cards & Desktop Rows) */}
      <div className="space-y-3">
        {filteredTickets.map((ticket) => (
          <div
            key={ticket.id}
            onClick={() => setSelectedTicket(ticket)}
            className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start sm:items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  ticket.priority === 'High'
                    ? 'bg-rose-50 text-rose-600'
                    : ticket.priority === 'Medium'
                    ? 'bg-amber-50 text-amber-600'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                {ticket.category === 'Billing' ? (
                  <CreditCard className="w-5 h-5" />
                ) : ticket.category === 'KYC' ? (
                  <ShieldCheck className="w-5 h-5" />
                ) : (
                  <LifeBuoy className="w-5 h-5" />
                )}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900 text-sm">{ticket.title}</span>
                  <span className="text-[11px] font-mono text-slate-400">{ticket.ticketNumber}</span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {ticket.tenant} • <span className="font-medium text-slate-700">{ticket.category}</span> • {ticket.date}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  ticket.priority === 'High'
                    ? 'bg-rose-100 text-rose-700'
                    : ticket.priority === 'Medium'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {ticket.priority} Priority
              </span>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                  ticket.status === 'Open'
                    ? 'bg-rose-50 text-rose-600'
                    : ticket.status === 'In Progress'
                    ? 'bg-amber-50 text-amber-600'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    ticket.status === 'Open'
                      ? 'bg-rose-500'
                      : ticket.status === 'In Progress'
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                />
                {ticket.status}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Ticket Details Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-5 w-full max-w-md space-y-4 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div>
                <h3 className="font-bold text-sm text-slate-900">{selectedTicket.title}</h3>
                <span className="text-[11px] text-slate-400 font-mono">{selectedTicket.ticketNumber} • {selectedTicket.tenant}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Category:</span>
                <strong className="text-slate-800">{selectedTicket.category}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Priority:</span>
                <strong className="text-slate-800">{selectedTicket.priority}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <strong className="text-blue-600">{selectedTicket.status}</strong>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setTickets(prev =>
                    prev.map(t =>
                      t.id === selectedTicket.id
                        ? { ...t, status: t.status === 'Resolved' ? 'Open' : 'Resolved' }
                        : t
                    )
                  );
                  setSelectedTicket(null);
                }}
                className="flex-1 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
              >
                {selectedTicket.status === 'Resolved' ? 'Reopen Ticket' : 'Mark as Resolved'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="py-2 px-4 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
