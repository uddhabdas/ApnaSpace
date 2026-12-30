'use client';

import { useEffect, useState } from 'react';

export const ROLES = {
  PLATFORM_SUPER_ADMIN: 'PLATFORM_SUPER_ADMIN',
  PG_OWNER: 'PG_OWNER',
  PG_MANAGER: 'PG_MANAGER',
  PG_STAFF: 'PG_STAFF',
  RESIDENT: 'RESIDENT',
} as const;

export type AppRole = (typeof ROLES)[keyof typeof ROLES];

export type PortalKey = 'admin' | 'owner' | 'manager' | 'resident';

export const PORTAL_ALLOWED_ROLES: Record<PortalKey, string[]> = {
  admin: [ROLES.PLATFORM_SUPER_ADMIN],
  owner: [ROLES.PG_OWNER, ROLES.PLATFORM_SUPER_ADMIN],
  manager: [ROLES.PG_MANAGER, ROLES.PG_STAFF, ROLES.PG_OWNER, ROLES.PLATFORM_SUPER_ADMIN],
  resident: [ROLES.RESIDENT, ROLES.PG_OWNER, ROLES.PG_MANAGER, ROLES.PLATFORM_SUPER_ADMIN],
};

export type Permission =
  | 'properties:manage'
  | 'rooms:manage'
  | 'residents:manage'
  | 'invoices:manage'
  | 'payments:manage'
  | 'staff:manage'
  | 'billing:manage'
  | 'settings:manage'
  | 'platform:manage';

export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  [ROLES.PLATFORM_SUPER_ADMIN]: [
    'properties:manage',
    'rooms:manage',
    'residents:manage',
    'invoices:manage',
    'payments:manage',
    'staff:manage',
    'billing:manage',
    'settings:manage',
    'platform:manage',
  ],
  [ROLES.PG_OWNER]: [
    'properties:manage',
    'rooms:manage',
    'residents:manage',
    'invoices:manage',
    'payments:manage',
    'staff:manage',
    'billing:manage',
    'settings:manage',
  ],
  [ROLES.PG_MANAGER]: [
    'properties:manage',
    'rooms:manage',
    'residents:manage',
    'invoices:manage',
    'payments:manage',
  ],
  [ROLES.PG_STAFF]: ['rooms:manage', 'residents:manage'],
  [ROLES.RESIDENT]: [],
};

export function hasAnyRole(userRoles: string[], allowedRoles: string[]): boolean {
  return userRoles.some((r) => allowedRoles.includes(r));
}

export function hasPermission(userRoles: string[], permission: Permission): boolean {
  return userRoles.some((role) => (ROLE_PERMISSIONS[role] || []).includes(permission));
}

export function getStoredRoles(): string[] {
  if (typeof window === 'undefined') return [];
  const roles: string[] = [];
  try {
    const rawUser = localStorage.getItem('apnaspace_user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed.role) roles.push(parsed.role);
      if (parsed.isPlatformSuperAdmin && !roles.includes(ROLES.PLATFORM_SUPER_ADMIN)) {
        roles.push(ROLES.PLATFORM_SUPER_ADMIN);
      }
    }
    const rawRoles = localStorage.getItem('apnaspace_roles');
    if (rawRoles) {
      const parsedRoles = JSON.parse(rawRoles);
      if (Array.isArray(parsedRoles)) {
        for (const r of parsedRoles) {
          if (typeof r === 'string' && !roles.includes(r)) roles.push(r);
        }
      }
    }
  } catch {
    // ignore storage parse error
  }
  return roles;
}

export function usePermissions() {
  const [roles, setRoles] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setRoles(getStoredRoles());
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('apnaspace_auth_change', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('apnaspace_auth_change', sync);
    };
  }, []);

  return {
    roles,
    can: (permission: Permission) => hasPermission(roles, permission),
    hasRole: (allowed: string[]) => hasAnyRole(roles, allowed),
  };
}
