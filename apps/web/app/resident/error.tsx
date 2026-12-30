'use client';
import { PortalError } from '@/components/ui/PortalError';
export default function ResidentError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <PortalError portalName="Resident Portal" error={error} reset={reset} />;
}
