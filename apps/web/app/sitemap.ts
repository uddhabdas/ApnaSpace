import { MetadataRoute } from 'next';
import { APP_CONFIG } from '@/lib/config';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://apnaspace.app';
  const apiUrl = APP_CONFIG.apiUrl;
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/find-pg`,
      lastModified: now,
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/cities`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
  ];

  try {
    const res = await fetch(`${apiUrl}/public/pgs?limit=100`, {
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: Array<{ slug?: string }> };
      const pgRoutes: MetadataRoute.Sitemap = (json.data || [])
        .filter((pg) => Boolean(pg.slug))
        .map((pg) => ({
          url: `${baseUrl}/pg/${pg.slug}`,
          lastModified: now,
          changeFrequency: 'daily',
          priority: 0.8,
        }));
      return [...staticRoutes, ...pgRoutes];
    }
  } catch {
    // Fallback to static routes if API is unreachable during build
  }

  return staticRoutes;
}
