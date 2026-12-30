'use client';
import { PortalError } from '@/components/ui/PortalError';
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <PortalError portalName="Super Admin Portal" error={error} reset={reset} />;
}
