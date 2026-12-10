import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiFetch } from '../lib/api';
import { config } from '../lib/config';
import { clearSession, getAccessToken, setSession } from '../lib/storage';

type AuthContextValue = {
  accessToken: string | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      const token = await getAccessToken();
      setAccessToken(token);
      setLoading(false);
    })();
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await fetch(`${config.apiUrl}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-Host': config.tenantHost,
        ...(config.tenantId ? { 'X-Tenant-Id': config.tenantId } : {}),
      },
      body: JSON.stringify({ identifier, password }),
    });
    const json = (await res.json()) as {
      success: boolean;
      data?: { accessToken: string; refreshToken?: string; tenantId?: string };
      error?: { message?: string };
    };
    if (!json.success || !json.data?.accessToken) {
      return json.error?.message ?? 'Login failed';
    }
    await setSession({
      accessToken: json.data.accessToken,
      refreshToken: json.data.refreshToken,
      tenantId: json.data.tenantId,
    });
    setAccessToken(json.data.accessToken);
    return null;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    await clearSession();
    setAccessToken(null);
  }, []);

  const value = useMemo(
    () => ({ accessToken, loading, login, logout }),
    [accessToken, loading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
}