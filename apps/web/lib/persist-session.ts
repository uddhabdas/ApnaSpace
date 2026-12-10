export type AuthSessionPayload = {
  accessToken: string;
  refreshToken?: string;
  tenantId?: string | null;
  user: {
    id: string;
    email?: string | null;
    mobile: string;
    isPlatformSuperAdmin?: boolean;
    role?: string;
    tenantId?: string;
  };
  role: string;
  roles?: string[];
};

export function persistAuthSession(data: AuthSessionPayload) {
  if (typeof window === 'undefined') return;

  const roles = data.roles?.length ? data.roles : [data.role];
  const userObj = {
    ...data.user,
    tenantId: data.tenantId ?? data.user.tenantId,
    role: data.role || roles[0],
  };

  localStorage.setItem('apnaspace_access_token', data.accessToken);
  if (data.tenantId) {
    localStorage.setItem('apnaspace_active_tenant_id', data.tenantId);
  }
  if (data.refreshToken) {
    localStorage.setItem('apnaspace_refresh_token', data.refreshToken);
  }
  localStorage.setItem('apnaspace_user', JSON.stringify(userObj));
  localStorage.setItem('apnaspace_roles', JSON.stringify(roles));

  try {
    document.cookie = `apnaspace_access_token=${data.accessToken}; path=/; max-age=604800; SameSite=Lax`;
  } catch {
    /* ignore */
  }

  window.dispatchEvent(new Event('apnaspace_auth_change'));
}