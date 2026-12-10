'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  GoogleOAuthProvider,
  GoogleLogin,
  type CredentialResponse,
} from '@react-oauth/google';
import { Loader2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { persistAuthSession } from '@/lib/persist-session';
import { GoogleLogo } from './GoogleLogo';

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

function GoogleSignInInner({
  onError,
  redirectTo = '/resident',
}: Omit<Props, 'className'>) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [buttonWidth, setButtonWidth] = useState(320);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setButtonWidth(Math.max(280, Math.floor(el.offsetWidth)));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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
    <div ref={containerRef} className="relative w-full">
      {/* Visible ApnaSpace-styled row with official Google colours logo */}
      <div
        className={`pointer-events-none flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 shadow-subtle ${busy ? 'opacity-60' : ''}`}
      >
        {busy ? (
          <Loader2 className="h-5 w-5 animate-spin text-slate-500" />
        ) : (
          <GoogleLogo className="h-5 w-5 shrink-0" />
        )}
        <span>Continue with Google</span>
      </div>

      {/* Official Google button (clickable) aligned on top — includes Google branding */}
      <div
        className={`absolute inset-0 flex items-center justify-center overflow-hidden ${busy ? 'pointer-events-none' : ''}`}
      >
        <div className="h-12 w-full [&>div]:!h-12 [&_div[role='button']]:opacity-[0.011] [&_iframe]:!h-12">
          <GoogleLogin
            onSuccess={handleSuccess}
            onError={() => onError?.('Google sign-in was cancelled or blocked.')}
            theme="outline"
            size="large"
            shape="rectangular"
            text="continue_with"
            width={buttonWidth}
          />
        </div>
      </div>
    </div>
  );
}

export function ResidentGoogleSignIn({ onError, redirectTo = '/resident', className }: Props) {
  const envClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? '';
  const [clientId, setClientId] = useState(envClientId);

  useEffect(() => {
    if (envClientId) return;
    void apiFetch<{ enabled: boolean; clientId: string | null }>(
      '/auth/resident/google/config',
    ).then((res) => {
      if (res.success && res.data?.clientId) {
        setClientId(res.data.clientId);
      }
    });
  }, [envClientId]);

  if (!clientId) {
    return (
      <p className="text-xs leading-relaxed text-slate-500">
        Google sign-in is not configured yet. Use mobile OTP or ask your PG to add your email on
        your resident profile.
      </p>
    );
  }

  return (
    <div className={className}>
      <GoogleOAuthProvider clientId={clientId}>
        <GoogleSignInInner onError={onError} redirectTo={redirectTo} />
      </GoogleOAuthProvider>
    </div>
  );
}