'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

export type PlatformCityOption = {
  id: string;
  name: string;
  state?: string | null;
  slug?: string;
  pgCount?: number;
};

let cache: PlatformCityOption[] | null = null;
let inflight: Promise<PlatformCityOption[]> | null = null;

async function loadCities(): Promise<PlatformCityOption[]> {
  if (cache) return cache;
  if (!inflight) {
    inflight = (async () => {
      const res = await apiFetch<PlatformCityOption[]>('/public/cities');
      const items = res.success && Array.isArray(res.data) ? res.data : [];
      cache = items;
      return items;
    })();
  }
  return inflight;
}

export function invalidatePlatformCitiesCache() {
  cache = null;
  inflight = null;
}

export function usePlatformCities() {
  const [cities, setCities] = useState<PlatformCityOption[]>(cache ?? []);
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    let mounted = true;
    void loadCities().then((items) => {
      if (mounted) {
        setCities(items);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  return { cities, loading };
}