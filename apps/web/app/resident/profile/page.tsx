'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  User,
  Phone,
  Mail,
  ShieldCheck,
  Building2,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Plus,
  Lock,
  LogOut,
  Save,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type ResidentProfile = {
  id: string;
  lifecycleStatus: string;
  expectedCheckIn: string | null;
  profile?: {
    fullName: string | null;
    gender: string | null;
    dateOfBirth: string | null;
  } | null;
  user?: {
    mobile: string;
    email: string | null;
  };
  stays?: Array<{
    property?: { name: string } | null;
  }>;
};

type EmergencyContact = {
  id: string;
  name: string;
  phone: string;
  relationship: string;
};

export default function ResidentProfilePage() {
  const [resident, setResident] = useState<ResidentProfile | null>(null);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER' | 'UNSPECIFIED'>('UNSPECIFIED');
  const [savingProfile, setSavingProfile] = useState(false);

  // New emergency contact form state
  const [showAddContact, setShowAddContact] = useState(false);
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cRelationship, setCRelationship] = useState('Parent');
  const [savingContact, setSavingContact] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const token = () =>
    typeof window !== 'undefined'
      ? localStorage.getItem('apnaspace_access_token') ?? undefined
      : undefined;

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const [resMe, resContacts] = await Promise.all([
        apiFetch<ResidentProfile>('/residents/me', { token: token() }),
        apiFetch<EmergencyContact[]>('/residents/me/emergency-contacts', { token: token() }),
      ]);

      if (resMe.success && resMe.data) {
        setResident(resMe.data);
        setFullName(resMe.data.profile?.fullName || '');
        setEmail(resMe.data.user?.email || '');
        setGender((resMe.data.profile?.gender as any) || 'UNSPECIFIED');
      }

      if (resContacts.success && Array.isArray(resContacts.data)) {
        setContacts(resContacts.data);
      }
      setError(null);
    } catch {
      setError('Unable to fetch profile details');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await apiFetch('/residents/me/profile', {
        method: 'PATCH',
        token: token(),
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim() || undefined,
          gender,
        }),
      });

      if (res.success) {
        setSuccessMessage('Profile information saved successfully!');
        await loadProfile();
      } else {
        setError(res.error?.message || 'Failed to update profile');
      }
    } catch {
      setError('Network error saving profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim() || !cPhone.trim()) {
      setError('Name and phone are required for emergency contacts.');
      return;
    }

    setSavingContact(true);
    setError(null);

    try {
      const res = await apiFetch<EmergencyContact>('/residents/me/emergency-contacts', {
        method: 'POST',
        token: token(),
        body: JSON.stringify({
          name: cName.trim(),
          phone: cPhone.trim(),
          relationship: cRelationship,
        }),
      });

      if (res.success && res.data) {
        setContacts((prev) => [...prev, res.data]);
        setCName('');
        setCPhone('');
        setShowAddContact(false);
        setSuccessMessage('Emergency contact added successfully.');
      } else {
        setError(res.error?.message || 'Failed to save emergency contact');
      }
    } catch {
      setError('Network error saving contact');
    } finally {
      setSavingContact(false);
    }
  };

  const handleDeleteContact = async (id: string) => {
    try {
      const res = await apiFetch(`/residents/me/emergency-contacts/${id}`, {
        method: 'DELETE',
        token: token(),
      });
      if (res.success) {
        setContacts((prev) => prev.filter((c) => c.id !== id));
      }
    } catch {
      // Ignore
    }
  };

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('apnaspace_access_token');
      localStorage.removeItem('apnaspace_refresh_token');
      window.location.href = '/login';
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">Profile & Settings</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Manage personal details, emergency contacts, and account security
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold self-start sm:self-auto transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Two Column Layout: Profile & Emergency Contacts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Personal Details Form */}
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-subtle space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
            <div className="w-10 h-10 rounded-xl bg-[#EEF4FF] text-[#1F4B99] flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Personal Information</h2>
              <p className="text-xs text-[#64748B]">Editable profile details</p>
            </div>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-1">
                Full Legal Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white text-[#0F172A]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white text-[#0F172A]"
                placeholder="resident@example.com"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-1">
                Gender
              </label>
              <select
                value={gender}
                onChange={(e: any) => setGender(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[#E2E8F0] text-sm bg-white text-[#0F172A]"
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
                <option value="UNSPECIFIED">Prefer not to say</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#1F4B99] hover:bg-[#163875] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{savingProfile ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </form>

          {/* Non-editable system identifiers */}
          <div className="pt-4 border-t border-[#E2E8F0] text-xs space-y-2 text-[#64748B]">
            <p className="flex justify-between">
              <span>Account Mobile:</span>
              <span className="font-semibold text-[#0F172A]">
                {resident?.user?.mobile || 'Verified'}
              </span>
            </p>
            <p className="flex justify-between">
              <span>Stay Status:</span>
              <span className="font-semibold text-[#0F172A]">
                {resident?.lifecycleStatus || 'ACTIVE'}
              </span>
            </p>
          </div>
        </div>

        {/* Emergency Contacts */}
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-subtle space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Emergency Contacts</h2>
                <p className="text-xs text-[#64748B]">Required for PG safety protocols</p>
              </div>
            </div>

            {!showAddContact && (
              <button
                onClick={() => setShowAddContact(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#1F4B99] hover:bg-[#EEF4FF] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            )}
          </div>

          {showAddContact && (
            <form
              onSubmit={handleCreateContact}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3"
            >
              <h3 className="text-xs font-bold text-[#0F172A] uppercase">Add New Contact</h3>
              <div>
                <input
                  type="text"
                  placeholder="Contact Name (e.g. Ramesh Das)"
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  className="w-full p-2 rounded-xl border border-[#E2E8F0] text-xs bg-white text-[#0F172A]"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="tel"
                  placeholder="Phone (+91...)"
                  value={cPhone}
                  onChange={(e) => setCPhone(e.target.value)}
                  className="w-full p-2 rounded-xl border border-[#E2E8F0] text-xs bg-white text-[#0F172A]"
                  required
                />
                <select
                  value={cRelationship}
                  onChange={(e) => setCRelationship(e.target.value)}
                  className="w-full p-2 rounded-xl border border-[#E2E8F0] text-xs bg-white text-[#0F172A]"
                >
                  <option value="Parent">Parent</option>
                  <option value="Guardian">Guardian</option>
                  <option value="Sibling">Sibling</option>
                  <option value="Spouse">Spouse</option>
                  <option value="Friend">Friend</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddContact(false)}
                  className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#64748B] hover:bg-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingContact}
                  className="px-4 py-1.5 rounded-lg bg-[#1F4B99] text-white text-xs font-bold hover:bg-[#163875] disabled:opacity-50"
                >
                  Save Contact
                </button>
              </div>
            </form>
          )}

          {contacts.length === 0 ? (
            <div className="text-center py-8 text-xs text-[#64748B]">
              <Phone className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p>No emergency contacts registered yet.</p>
              <button
                onClick={() => setShowAddContact(true)}
                className="mt-2 text-[#1F4B99] font-semibold hover:underline"
              >
                + Add primary contact
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {contacts.map((contact) => (
                <div
                  key={contact.id}
                  className="p-3.5 rounded-xl border border-[#E2E8F0] bg-white flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0F172A]">{contact.name}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {contact.relationship} • {contact.phone}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteContact(contact.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Remove"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
