'use client';
import { PortalError } from '@/components/ui/PortalError';
export default function ManagerError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <PortalError portalName="Manager Portal" error={error} reset={reset} />;
}
