'use client';

import type { ReactNode } from 'react';
import { isDemoModeEnabled } from '@/lib/demo-mode';

/** Renders children only when demo mode is enabled (never in production). */
export function DemoOnly({ children }: { children: ReactNode }) {
  if (!isDemoModeEnabled()) {
    return null;
  }
  return <>{children}</>;
}