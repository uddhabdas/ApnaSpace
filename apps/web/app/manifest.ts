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
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/logo-icon.png', sizes: '283x245', type: 'image/png' },
    ],
  };
}
