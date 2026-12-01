'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Wrench,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Send,
  Sparkles,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

const CATEGORIES = [
  'Plumbing',
  'Electrical',
  'AC & Appliances',
  'Carpentry & Furniture',
  'Housekeeping & Cleaning',
  'Wi-Fi & Network',
  'Pest Control',
  'Other',
];

export default function NewMaintenancePage() {
  const router = useRouter();

  const [category, setCategory] = useState('Plumbing');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<{ id: string; title: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || title.length < 2) {
      setError('Please provide a descriptive subject of at least 2 characters.');
      return;
    }
    if (!description.trim() || description.length < 5) {
      setError('Please provide details in the description (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    setError(null);

    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('apnaspace_access_token') ?? undefined
        : undefined;

    try {
      const res = await apiFetch<any>('/residents/me/complaints', {
        method: 'POST',
        token,
        body: JSON.stringify({
          category,
          title: title.trim(),
          description: description.trim(),
        }),
      });

      if (res.success && res.data) {
        setCreatedTicket({ id: res.data.id, title: res.data.title });
      } else {
        setError(res.error?.message || 'Failed to submit maintenance request');
      }
    } catch {
      setError('Network error while creating ticket');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdTicket) {
    return (
      <div className="max-w-lg mx-auto my-12 bg-white rounded-3xl border border-[#E2E8F0] p-8 text-center shadow-card animate-in fade-in zoom-in-95 duration-200">
        <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-[#0F172A]">Request Raised Successfully!</h2>
        <p className="text-xs text-[#64748B] mt-1">Ticket Reference: #{createdTicket.id.slice(0, 8)}</p>
        <p className="text-sm text-[#0F172A] font-semibold mt-3">&ldquo;{createdTicket.title}&rdquo;</p>
        <p className="text-xs text-[#64748B] mt-2 max-w-sm mx-auto">
          Our property manager and maintenance staff have received your ticket and will update you shortly.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
          <Link
            href="/resident/maintenance"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white text-xs sm:text-sm font-bold transition-colors"
          >
            <span>View All Requests</span>
          </Link>
          <button
            onClick={() => {
              setCreatedTicket(null);
              setTitle('');
              setDescription('');
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-[#0F172A] text-xs sm:text-sm font-semibold transition-colors"
          >
            <span>Raise Another Request</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back Button */}
      <Link
        href="/resident/maintenance"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#0F172A] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Requests</span>
      </Link>

      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-subtle">
        <div className="flex items-center gap-3 pb-5 border-b border-[#E2E8F0]">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF4FF] text-[#1F4B99] flex items-center justify-center">
            <Wrench className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#0F172A]">
              Raise Maintenance Request
            </h1>
            <p className="text-xs text-[#64748B]">
              Submit repair or room service requests directly to property staff
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {/* Category */}
          <div>
            <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-2">
              Category *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`p-2.5 rounded-xl text-xs font-semibold text-center border transition-all ${
                    category === cat
                      ? 'border-[#1F4B99] bg-[#EEF4FF] text-[#1F4B99] shadow-sm'
                      : 'border-[#E2E8F0] text-[#64748B] hover:border-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Subject */}
          <div>
            <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-1.5">
              Subject / Brief Issue *
            </label>
            <input
              type="text"
              placeholder="e.g. Geyser in washroom not heating water"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              className="w-full p-3 rounded-xl border border-[#E2E8F0] text-sm bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#1F4B99]/20 focus:border-[#1F4B99]"
              required
            />
          </div>

          {/* Description */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                Detailed Description *
              </label>
              <span className="text-[11px] text-[#64748B]">{description.length}/2000</span>
            </div>
            <textarea
              rows={5}
              placeholder="Please describe the problem, when it started, and any relevant details (e.g. leaking pipe, power trip, AC cooling issue)..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
              className="w-full p-3 rounded-xl border border-[#E2E8F0] text-sm bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#1F4B99]/20 focus:border-[#1F4B99] resize-none"
              required
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Submitting Ticket...' : 'Submit Request'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
