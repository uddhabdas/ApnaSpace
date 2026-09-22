import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://apnaspace.app';

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/find-pg', '/cities', '/pg/'],
        disallow: [
          '/admin/',
          '/admin/*',
          '/owner/',
          '/owner/*',
          '/manager/',
          '/manager/*',
          '/resident/',
          '/resident/*',
          '/api/',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
