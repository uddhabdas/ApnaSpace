import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'ApnaSpace',
  description: 'Multi-tenant PG, hostel, and co-living operations platform.',
  applicationName: 'ApnaSpace',
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#1F4B99',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
