const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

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

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { host?: string; token?: string } = {},
): Promise<ApiResult<T>> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (options.token) headers.set('Authorization', `Bearer ${options.token}`);
  if (options.host) headers.set('X-Forwarded-Host', options.host);

  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      credentials: 'include',
    });

    if (res.status === 401 && typeof window !== 'undefined') {
      // Clear expired token if unauthorized
      localStorage.removeItem('apnaspace_access_token');
      // If currently on an authenticated portal route, redirect to login
      const pathname = window.location.pathname;
      if (
        (pathname.startsWith('/admin') ||
          pathname.startsWith('/owner') ||
          pathname.startsWith('/manager') ||
          pathname.startsWith('/resident')) &&
        !pathname.includes('login')
      ) {
        window.location.href = '/';
      }
    }

    const json = (await res.json()) as ApiResult<T>;
    const requestId = res.headers.get('x-request-id') ?? undefined;
    if (requestId && !json.requestId) {
      json.requestId = requestId;
    }
    return json;
  } catch (err: any) {
    return {
      success: false,
      data: null as unknown as T,
      error: {
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Unable to connect to ApnaSpace API',
      },
    };
  }
}

