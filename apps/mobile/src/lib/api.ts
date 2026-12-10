import { config } from './config';
import { getAccessToken, getRefreshToken, getTenantId, setSession } from './storage';

export type ApiResult<T> = {
  success: boolean;
  data: T;
  error?: { message?: string };
};

async function refreshAccessToken(): Promise<string | null> {
  const refresh = await getRefreshToken();
  if (!refresh) return null;
  const tenantId = (await getTenantId()) || config.tenantId;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Forwarded-Host': config.tenantHost,
  };
  if (tenantId) headers['X-Tenant-Id'] = tenantId;

  const res = await fetch(`${config.apiUrl}/auth/refresh`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ refreshToken: refresh }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as ApiResult<{ accessToken: string; refreshToken?: string }>;
  if (!json.success) return null;
  await setSession({
    accessToken: json.data.accessToken,
    refreshToken: json.data.refreshToken,
    tenantId: tenantId || undefined,
  });
  return json.data.accessToken;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { retry?: boolean } = {},
): Promise<ApiResult<T>> {
  let token = await getAccessToken();
  const tenantId = (await getTenantId()) || config.tenantId;
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  headers.set('X-Forwarded-Host', config.tenantHost);
  if (tenantId) headers.set('X-Tenant-Id', tenantId);
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(`${config.apiUrl}${path}`, { ...options, headers });
  if (res.status === 401 && !options.retry && !path.startsWith('/auth/')) {
    const next = await refreshAccessToken();
    if (next) return apiFetch<T>(path, { ...options, retry: true });
  }
  return (await res.json()) as ApiResult<T>;
}