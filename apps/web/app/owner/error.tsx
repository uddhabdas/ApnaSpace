'use client';
import { PortalError } from '@/components/ui/PortalError';
export default function OwnerError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <PortalError portalName="Owner Portal" error={error} reset={reset} />;
}
