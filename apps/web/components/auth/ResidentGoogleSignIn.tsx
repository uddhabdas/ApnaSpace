'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GoogleOAuthProvider, GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import { apiFetch } from '@/lib/api';
import { persistAuthSession } from '@/lib/persist-session';

type Props = {
  onError?: (message: string) => void;
  redirectTo?: string;
  className?: string;
};

type AuthUser = {
  id: string;
  email: string | null;
  mobile: string;
  isPlatformSuperAdmin: boolean;
};

function GoogleButton({
  onError,
  redirectTo,
}: {
  onError?: (message: string) => void;
  redirectTo: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const handleSuccess = useCallback(
    async (response: CredentialResponse) => {
      const idToken = response.credential;
      if (!idToken) {
        onError?.('Google did not return a sign-in token.');
        return;
      }
      setBusy(true);
      try {
        const res = await apiFetch<{
          accessToken: string;
          refreshToken?: string;
          tenantId: string;
          user: AuthUser;
          role: string;
          roles: string[];
        }>('/auth/resident/google', {
          method: 'POST',
          body: JSON.stringify({ idToken }),
        });

        if (!res.success || !res.data?.accessToken) {
          onError?.(res.error?.message || 'Google sign-in failed.');
          return;
        }

        persistAuthSession({
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
          tenantId: res.data.tenantId,
          user: res.data.user,
          role: res.data.role,
          roles: res.data.roles,
        });

        router.push(redirectTo);
      } catch (err: unknown) {
        onError?.(err instanceof Error ? err.message : 'Google sign-in failed.');
      } finally {
        setBusy(false);
      }
    },
    [onError, redirectTo, router],
  );

  return (
    <div className={busy ? 'pointer-events-none opacity-60' : 'w-full [&>div]:!w-full'}>
      <GoogleLogin
        onSuccess={handleSuccess}
        onError={() => onError?.('Google sign-in was cancelled or blocked.')}
        theme="outline"
        size="large"
        shape="rectangular"
        text="continue_with"
        width={320}
      />
    </div>
  );
}

export function ResidentGoogleSignIn({ onError, redirectTo = '/resident', className }: Props) {
  const envClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? '';
  const [clientId, setClientId] = useState(envClientId);

  useEffect(() => {
    if (envClientId) return;
    void apiFetch<{ enabled: boolean; clientId: string | null }>('/auth/resident/google/config').then(
      (res) => {
        if (res.success && res.data?.clientId) {
          setClientId(res.data.clientId);
        }
      },
    );
  }, [envClientId]);

  if (!clientId) {
    return (
      <p className="text-xs leading-relaxed text-slate-500">
        Google sign-in is not configured yet. Use mobile OTP or ask your PG to add your email on your
        resident profile.
      </p>
    );
  }

  return (
    <div className={className}>
      <GoogleOAuthProvider clientId={clientId}>
        <GoogleButton onError={onError} redirectTo={redirectTo} />
      </GoogleOAuthProvider>
    </div>
  );
}