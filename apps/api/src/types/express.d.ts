import type { RoleCode } from '@prisma/client';

export type RequestUser = {
  id: string;
  mobile: string;
  email: string | null;
  isPlatformSuperAdmin: boolean;
  role?: RoleCode;
  tenantId?: string;
};

declare global {
  namespace Express {
    interface Request {
      user?: RequestUser;
      apnaTenantId?: string;
    }
  }
}

export {};
