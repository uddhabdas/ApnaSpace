import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ApnaSpace Resident',
    short_name: 'ApnaSpace',
    description: 'Resident portal for properties on ApnaSpace',
    start_url: '/resident',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#1F4B99',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
