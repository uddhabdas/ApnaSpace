export type RoleCode =
  | 'PLATFORM_SUPER_ADMIN'
  | 'PG_OWNER'
  | 'PG_MANAGER'
  | 'PG_STAFF'
  | 'RESIDENT';

export type ApiSuccess<T> = {
  success: true;
  data: T;
};

export type ApiError = {
  success: false;
  error: {
    code: string;
    message: string;
  };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export type AuthUser = {
  id: string;
  mobile: string;
  email: string | null;
  isPlatformSuperAdmin: boolean;
};

export type TenantBrandingPublic = {
  name: string;
  tagline: string | null;
  logoUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  showPoweredBy: boolean;
};
