'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Globe,
  Save,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Image as ImageIcon,
  Sparkles,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { LocationPicker } from '@/components/location-picker';

const COMMON_AMENITIES = [
  'High-speed WiFi',
  'Air Conditioning',
  'Power Backup',
  'RO Drinking Water',
  'Daily Housekeeping',
  'Washing Machine',
  'CCTV Surveillance',
  'Biometric Access',
  'Attached Bathroom',
  'Geyser / Hot Water',
  'Lift / Elevator',
  'Two-Wheeler Parking',
  'Four-Wheeler Parking',
  'Gym / Fitness',
  'Study Desk & Chair',
  'Cupboard & Storage',
];

type RoomType = {
  name: string;
  pricePaise: number;
  description?: string;
};

type ProfileData = {
  id?: string;
  slug: string;
  name: string;
  shortDescription?: string;
  description?: string;
  visibility: 'PUBLIC' | 'UNLISTED' | 'SUSPENDED';
  customUrl?: string;
  genderPolicy: 'COED' | 'MALE' | 'FEMALE';
  foodIncluded: boolean;
  foodType?: string;
  startingPricePaise?: number;
  minPricePaise?: number;
  maxPricePaise?: number;
  roomTypes: RoomType[];
  amenities: string[];
  rules: string[];
  photos: string[];
  coverImageUrl?: string;
  logoUrl?: string;
  contactPhone?: string;
  contactEmail?: string;
  address?: string;
  locality?: string;
  city?: string;
  state?: string;
  pincode?: string;
  latitude?: number | null;
  longitude?: number | null;
};

export default function OwnerPublicProfilePage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // New Rule input
  const [newRule, setNewRule] = useState('');

  // New Room Type inputs
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomPrice, setNewRoomPrice] = useState('');
  const [newRoomDesc, setNewRoomDesc] = useState('');

  const token = () => (typeof window !== 'undefined' ? localStorage.getItem('apnaspace_access_token') ?? undefined : undefined);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<ProfileData>('/tenants/current/public-profile', {
        token: token(),
      });
      if (!res.success) {
        setError(res.error?.message || 'Failed to load public profile');
        return;
      }
      setProfile({
        ...res.data,
        roomTypes: res.data.roomTypes || [],
        amenities: res.data.amenities || [],
        rules: res.data.rules || [],
        photos: res.data.photos || [],
      });
    } catch {
      setError('Unable to reach tenant profile service');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await apiFetch<ProfileData>('/tenants/current/public-profile', {
        method: 'PUT',
        token: token(),
        body: JSON.stringify(profile),
      });

      if (!res.success) {
        setError(res.error?.message || 'Failed to update profile');
        return;
      }

      setProfile(res.data);
      setSuccess('Public profile updated and published successfully!');
      setTimeout(() => setSuccess(null), 3500);
    } catch {
      setError('Profile save request failed');
    } finally {
      setSaving(false);
    }
  };

  const toggleAmenity = (item: string) => {
    if (!profile) return;
    const current = profile.amenities || [];
    const next = current.includes(item)
      ? current.filter((a) => a !== item)
      : [...current, item];
    setProfile({ ...profile, amenities: next });
  };

  const handleAddRule = () => {
    if (!newRule.trim() || !profile) return;
    setProfile({ ...profile, rules: [...(profile.rules || []), newRule.trim()] });
    setNewRule('');
  };

  const handleRemoveRule = (index: number) => {
    if (!profile) return;
    const next = [...(profile.rules || [])];
    next.splice(index, 1);
    setProfile({ ...profile, rules: next });
  };

  const handleAddRoomType = () => {
    if (!newRoomName.trim() || !newRoomPrice || !profile) return;
    const priceNum = Math.round(parseFloat(newRoomPrice) * 100);
    setProfile({
      ...profile,
      roomTypes: [
        ...(profile.roomTypes || []),
        { name: newRoomName.trim(), pricePaise: priceNum, description: newRoomDesc.trim() || undefined },
      ],
    });
    setNewRoomName('');
    setNewRoomPrice('');
    setNewRoomDesc('');
  };

  const handleRemoveRoomType = (index: number) => {
    if (!profile) return;
    const next = [...(profile.roomTypes || [])];
    next.splice(index, 1);
    setProfile({ ...profile, roomTypes: next });
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-muted">Loading public profile settings...</div>;
  }

  if (!profile) {
    return <div className="p-8 text-center text-xs text-rose-600">Failed to load profile.</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-brand">Discovery Engine</span>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Public PG Profile & Website</h1>
          <p className="mt-1 text-xs text-muted">
            Configure how your PG appears on ApnaSpace public discovery and prospective resident search.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={`/pg/${profile.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <span>Live Preview</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand/90 disabled:opacity-50 transition"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Publishing...' : 'Publish Profile'}</span>
          </button>
        </div>
      </div>

      {success && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs font-medium text-rose-800">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-8 text-xs">
        {/* Listing Visibility & Basic Info */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-ink">Visibility & Brand Identity</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Listing Visibility</label>
              <select
                value={profile.visibility}
                onChange={(e) => setProfile({ ...profile, visibility: e.target.value as any })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:border-brand focus:outline-none"
              >
                <option value="PUBLIC">PUBLIC — Listed on ApnaSpace Discovery & Search</option>
                <option value="UNLISTED">UNLISTED — Only accessible via direct URL link</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">URL Slug</label>
              <input
                type="text"
                value={profile.slug}
                onChange={(e) => setProfile({ ...profile, slug: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono text-slate-800 focus:border-brand focus:outline-none"
              />
              <span className="text-[10px] text-muted">Public link: /pg/{profile.slug}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Public Display Name *</label>
              <input
                type="text"
                required
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Custom External URL (Optional)</label>
              <input
                type="url"
                placeholder="https://mycustompgsite.com"
                value={profile.customUrl || ''}
                onChange={(e) => setProfile({ ...profile, customUrl: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Short Tagline (Shown on Search Cards)</label>
            <input
              type="text"
              placeholder="e.g. Modern Coliving with High-Speed WiFi & Homely Meals"
              value={profile.shortDescription || ''}
              onChange={(e) => setProfile({ ...profile, shortDescription: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Detailed Description</label>
            <textarea
              rows={4}
              placeholder="Describe your property, environment, nearby IT parks / colleges, and culture..."
              value={profile.description || ''}
              onChange={(e) => setProfile({ ...profile, description: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
            />
          </div>
        </section>

        {/* Pricing, Gender & Food Policy */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-ink">Pricing & Accommodations Policy</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Gender Policy</label>
              <select
                value={profile.genderPolicy}
                onChange={(e) => setProfile({ ...profile, genderPolicy: e.target.value as any })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              >
                <option value="COED">Co-ed (All Genders)</option>
                <option value="MALE">Gents Only</option>
                <option value="FEMALE">Ladies Only</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Food Included</label>
              <select
                value={profile.foodIncluded ? 'true' : 'false'}
                onChange={(e) => setProfile({ ...profile, foodIncluded: e.target.value === 'true' })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              >
                <option value="false">No — Self cooking / outside</option>
                <option value="true">Yes — Meals included in rent</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Food Type</label>
              <input
                type="text"
                placeholder="e.g. South & North Indian Veg/Non-Veg"
                value={profile.foodType || ''}
                onChange={(e) => setProfile({ ...profile, foodType: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Starting Price (₹ / month) *</label>
              <input
                type="number"
                placeholder="e.g. 8500"
                value={profile.startingPricePaise ? Math.round(profile.startingPricePaise / 100) : ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    startingPricePaise: e.target.value ? Math.round(parseFloat(e.target.value) * 100) : undefined,
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Room Types & Pricing */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-ink">Room Types & Rates</h2>

          <div className="space-y-2">
            {(profile.roomTypes || []).map((rt, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
              >
                <div>
                  <span className="font-bold text-ink">{rt.name}</span>
                  {rt.description && <span className="text-muted ml-2">({rt.description})</span>}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-ink">
                    ₹{Math.round(rt.pricePaise / 100).toLocaleString('en-IN')}/mo
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveRoomType(idx)}
                    className="text-rose-600 hover:text-rose-800"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add Room Type Form */}
          <div className="rounded-xl border border-dashed border-slate-200 p-4 space-y-3 bg-slate-50/50">
            <span className="font-semibold text-slate-700 block">Add Room Type Option</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="e.g. Double Sharing (AC)"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-ink bg-white"
              />
              <input
                type="number"
                placeholder="Price (₹/mo)"
                value={newRoomPrice}
                onChange={(e) => setNewRoomPrice(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-ink bg-white"
              />
              <input
                type="text"
                placeholder="Notes (e.g. with balcony)"
                value={newRoomDesc}
                onChange={(e) => setNewRoomDesc(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-ink bg-white"
              />
            </div>
            <button
              type="button"
              onClick={handleAddRoomType}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Option</span>
            </button>
          </div>
        </section>

        {/* Location & GIS Coordinates */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-ink">Physical Address & GIS Geolocation</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Full Street Address</label>
              <input
                type="text"
                placeholder="e.g. #42, 5th Cross, 4th Block, Koramangala"
                value={profile.address || ''}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Locality / Area</label>
              <input
                type="text"
                placeholder="e.g. Koramangala"
                value={profile.locality || ''}
                onChange={(e) => setProfile({ ...profile, locality: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">City *</label>
              <input
                type="text"
                required
                placeholder="e.g. Bengaluru"
                value={profile.city || ''}
                onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">State</label>
              <input
                type="text"
                placeholder="e.g. Karnataka"
                value={profile.state || ''}
                onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Pincode</label>
              <input
                type="text"
                placeholder="e.g. 560034"
                value={profile.pincode || ''}
                onChange={(e) => setProfile({ ...profile, pincode: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          {/* Interactive GIS Location Picker */}
          <div className="pt-2">
            <LocationPicker
              latitude={profile.latitude}
              longitude={profile.longitude}
              locality={profile.locality}
              city={profile.city}
              onLocationChange={({ latitude, longitude }) => {
                setProfile({ ...profile, latitude, longitude });
              }}
            />
          </div>
        </section>

        {/* Amenities Selection */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-ink">Amenities & Facilities Checklist</h2>
          <p className="text-xs text-muted">
            Select the verified amenities available at this PG.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {COMMON_AMENITIES.map((item) => {
              const isSelected = (profile.amenities || []).includes(item);
              return (
                <button
                  type="button"
                  key={item}
                  onClick={() => toggleAmenity(item)}
                  className={`rounded-lg p-2.5 text-left text-xs font-medium border transition ${
                    isSelected
                      ? 'border-brand bg-brand/10 text-brand font-semibold'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {isSelected ? '✓ ' : '+ '}
                  {item}
                </button>
              );
            })}
          </div>
        </section>

        {/* House Rules */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-ink">House Rules & Policies</h2>

          <div className="space-y-2">
            {(profile.rules || []).map((rule, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800"
              >
                <span>• {rule}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveRule(idx)}
                  className="text-rose-600 hover:text-rose-800"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. Gate closes at 10:30 PM"
              value={newRule}
              onChange={(e) => setNewRule(e.target.value)}
              className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-ink"
            />
            <button
              type="button"
              onClick={handleAddRule}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
            >
              Add Rule
            </button>
          </div>
        </section>

        {/* Media & Photos */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-ink">Photos & Media URLs</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Cover Image URL</label>
              <input
                type="url"
                placeholder="https://images.example.com/pg-cover.jpg"
                value={profile.coverImageUrl || ''}
                onChange={(e) => setProfile({ ...profile, coverImageUrl: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Logo URL</label>
              <input
                type="url"
                placeholder="https://images.example.com/pg-logo.png"
                value={profile.logoUrl || ''}
                onChange={(e) => setProfile({ ...profile, logoUrl: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Contact Information */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-ink">Public Contact Information</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Inquiry Phone Number</label>
              <input
                type="tel"
                placeholder="+91 9876543210"
                value={profile.contactPhone || ''}
                onChange={(e) => setProfile({ ...profile, contactPhone: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Inquiry Email Address</label>
              <input
                type="email"
                placeholder="info@my-pg.com"
                value={profile.contactEmail || ''}
                onChange={(e) => setProfile({ ...profile, contactEmail: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-brand focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Bottom Save Action */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <Link
            href={`/pg/${profile.slug}`}
            target="_blank"
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Live Preview
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-brand px-6 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-brand/90 disabled:opacity-50 transition"
          >
            {saving ? 'Publishing...' : 'Save & Publish Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
