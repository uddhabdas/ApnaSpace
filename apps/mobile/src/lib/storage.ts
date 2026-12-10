import { Preferences } from '@capacitor/preferences';

const KEYS = {
  access: 'apnaspace_access_token',
  refresh: 'apnaspace_refresh_token',
  tenantId: 'apnaspace_tenant_id',
} as const;

export async function getAccessToken(): Promise<string | null> {
  const { value } = await Preferences.get({ key: KEYS.access });
  return value;
}

export async function getRefreshToken(): Promise<string | null> {
  const { value } = await Preferences.get({ key: KEYS.refresh });
  return value;
}

export async function getTenantId(): Promise<string | null> {
  const { value } = await Preferences.get({ key: KEYS.tenantId });
  return value || null;
}

export async function setSession(data: {
  accessToken: string;
  refreshToken?: string;
  tenantId?: string;
}) {
  await Preferences.set({ key: KEYS.access, value: data.accessToken });
  if (data.refreshToken) {
    await Preferences.set({ key: KEYS.refresh, value: data.refreshToken });
  }
  if (data.tenantId) {
    await Preferences.set({ key: KEYS.tenantId, value: data.tenantId });
  }
}

export async function clearSession() {
  await Preferences.remove({ key: KEYS.access });
  await Preferences.remove({ key: KEYS.refresh });
  await Preferences.remove({ key: KEYS.tenantId });
}