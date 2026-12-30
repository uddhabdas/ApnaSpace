'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Globe, ExternalLink, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { LoadingState } from '@/components/ui/LoadingState';

type ProfileData = {
  slug?: string;
  displayName?: string;
  tagline?: string;
  description?: string;
  city?: string;
  address?: string;
  contactPhone?: string;
  contactEmail?: string;
  isPublic?: boolean;
};

export default function PublicProfilePage() {
  const [profile, setProfile] = useState<ProfileData>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const res = await apiFetch<ProfileData>('/tenants/current/public-profile');
        if (res.success && res.data) {
          setProfile(res.data);
        }
      } catch {
        setError('Unable to load public profile.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccess(null);
    setError(null);
    const res = await apiFetch<ProfileData>('/tenants/current/public-profile', {
      method: 'PATCH',
      body: JSON.stringify(profile),
    });
    setSaving(false);
    if (!res.success) {
      setError(res.error?.message || 'Failed to update public profile');
      return;
    }
    setSuccess('Public profile updated.');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Public Profile"
        subtitle="Configure how your PG brand appears on the public discovery directory."
        actions={
          profile.slug && (
            <Link href={`/pg/${profile.slug}`} target="_blank">
              <Button variant="outline" size="sm" rightIcon={<ExternalLink className="w-3.5 h-3.5" />}>
                Preview Profile
              </Button>
            </Link>
          )
        }
      />

      {success && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading public profile..." />
      ) : (
        <Card>
          <CardHeader title="Brand & Listing Details" />
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Display Name"
                value={profile.displayName || ''}
                onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                placeholder="Sunrise Co-Living"
              />
              <Input
                label="Tagline"
                value={profile.tagline || ''}
                onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
                placeholder="Premium student & working professional PG"
              />
              <Input
                label="City"
                value={profile.city || ''}
                onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                placeholder="Bengaluru"
              />
              <Input
                label="Contact Phone"
                value={profile.contactPhone || ''}
                onChange={(e) => setProfile({ ...profile, contactPhone: e.target.value })}
                placeholder="+91 9876543210"
              />
              <Input
                label="Contact Email"
                type="email"
                value={profile.contactEmail || ''}
                onChange={(e) => setProfile({ ...profile, contactEmail: e.target.value })}
                placeholder="hello@sunrisepg.com"
              />
              <Input
                label="Address"
                value={profile.address || ''}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                placeholder="Indiranagar, Bengaluru"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-ink">Description</label>
              <textarea
                rows={4}
                value={profile.description || ''}
                onChange={(e) => setProfile({ ...profile, description: e.target.value })}
                className="w-full p-3 rounded-xl border border-surface-border text-xs sm:text-sm text-ink focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                placeholder="Describe your PG facilities, meals, security, and nearby landmarks..."
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(profile.isPublic)}
                onChange={(e) => setProfile({ ...profile, isPublic: e.target.checked })}
                className="rounded border-surface-border text-brand focus:ring-brand"
              />
              <Globe className="w-4 h-4 text-brand" />
              <span>Publish listing on public discovery (/find-pg)</span>
            </label>

            <div className="flex justify-end pt-2">
              <Button type="submit" loading={saving}>
                Save Public Profile
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
