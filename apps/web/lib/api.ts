import { APP_CONFIG } from './config';

const API_URL = APP_CONFIG.apiUrl;

export function getApiBaseUrl(): string {
  return API_URL;
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${API_URL}/health`, {
      method: 'GET',
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

export type ApiResult<T> = {
  success: boolean;
  data: T;
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  error?: { code: string; message: string; details?: Record<string, any> };
  requestId?: string;
};

let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

async function attemptTokenRefresh(): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;
  refreshPromise = (async () => {
    try {
      const storedRefreshToken = localStorage.getItem('apnaspace_refresh_token');
      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          refreshToken: storedRefreshToken || undefined,
        }),
        credentials: 'include',
      });

      if (!res.ok) {
        return null;
      }

      const json = await res.json();
      if (json.success && json.data?.accessToken) {
        const newAccess = json.data.accessToken;
        localStorage.setItem('apnaspace_access_token', newAccess);
        if (json.data.refreshToken) {
          localStorage.setItem('apnaspace_refresh_token', json.data.refreshToken);
        }
        if (json.data.tenantId) {
          localStorage.setItem('apnaspace_active_tenant_id', json.data.tenantId);
        }
        try {
          document.cookie = `apnaspace_access_token=${newAccess}; path=/; max-age=604800; SameSite=Lax`;
        } catch {}
        window.dispatchEvent(new Event('apnaspace_auth_change'));
        return newAccess;
      }
      return null;
    } catch {
      return null;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { host?: string; token?: string; redirectOn401?: boolean; _retry?: boolean } = {},
): Promise<ApiResult<T>> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');

  let activeToken = options.token;
  if (!activeToken && typeof window !== 'undefined') {
    activeToken = localStorage.getItem('apnaspace_access_token') || undefined;
  }
  if (activeToken) {
    headers.set('Authorization', `Bearer ${activeToken}`);
  }
  if (options.host) headers.set('X-Forwarded-Host', options.host);
  if (typeof window !== 'undefined' && !headers.has('X-Tenant-Id')) {
    const activeTenantId =
      localStorage.getItem('apnaspace_active_tenant_id') ||
      localStorage.getItem('apnaspace_tenant_id');
    if (activeTenantId && activeTenantId !== 'undefined' && activeTenantId !== 'null') {
      headers.set('X-Tenant-Id', activeTenantId);
    }
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), APP_CONFIG.apiTimeoutMs);
    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      credentials: 'include',
      signal: options.signal ?? controller.signal,
    });
    clearTimeout(timer);

    // Handle 401 Unauthorized with silent token refresh
    if (
      res.status === 401 &&
      !options._retry &&
      !path.startsWith('/auth/login') &&
      !path.startsWith('/auth/refresh') &&
      typeof window !== 'undefined'
    ) {
      const newToken = await attemptTokenRefresh();
      if (newToken) {
        // Retry the original request with the fresh access token
        return apiFetch<T>(path, {
          ...options,
          token: newToken,
          _retry: true,
        });
      }

      // If refresh failed and redirect is enabled, clean up and redirect
      if (options.redirectOn401 !== false) {
        localStorage.removeItem('apnaspace_access_token');
        localStorage.removeItem('apnaspace_refresh_token');
        window.dispatchEvent(new Event('apnaspace_auth_change'));

        const pathname = window.location.pathname;
        if (
          (pathname.startsWith('/admin') ||
            pathname.startsWith('/owner') ||
            pathname.startsWith('/manager') ||
            pathname.startsWith('/resident')) &&
          !pathname.includes('login')
        ) {
          if (pathname.startsWith('/resident')) {
            window.location.href = '/login?role=resident';
          } else if (pathname.startsWith('/owner')) {
            window.location.href = '/login?role=owner';
          } else if (pathname.startsWith('/manager')) {
            window.location.href = '/login?role=manager';
          } else {
            window.location.href = '/login';
          }
        }
      }
    }

    const json = (await res.json()) as ApiResult<T>;
    const requestId = res.headers.get('x-request-id') ?? undefined;
    if (requestId && !json.requestId) {
      json.requestId = requestId;
    }
    return json;
  } catch (err: any) {
    const rawMessage = err instanceof Error ? err.message : String(err);
    const isGenericNetworkFailure =
      rawMessage === 'Load failed' ||
      rawMessage === 'Failed to fetch' ||
      rawMessage.toLowerCase().includes('networkerror');

    return {
      success: false,
      data: null as unknown as T,
      error: {
        code: 'NETWORK_ERROR',
        message: isGenericNetworkFailure
          ? `Unable to connect to the ApnaSpace API server (${API_URL}). Please ensure the backend is running.`
          : rawMessage,
      },
    };
  }
}
