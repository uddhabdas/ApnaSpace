import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_NAME: z.string().default('ApnaSpace'),
  APP_URL: z.string().optional(),
  WEB_ORIGIN: z.string().default('http://localhost:3000'),
  API_PUBLIC_URL: z.string().default('http://localhost:4000'),
  TENANT_BASE_DOMAIN: z.string().default('apnaspace.com'),
  TENANT_LOCAL_DOMAIN: z.string().default('localhost'),
  OTP_DEV_BYPASS: z
    .string()
    .optional()
    .transform((v) => v === 'true' || v === '1'),
  DEMO_MODE: z
    .string()
    .optional()
    .transform((v) => v === 'true' || v === '1'),

  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1).default('redis://localhost:6379'),

  JWT_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('30d'),

  /** Google OAuth client ID (Web) — used to verify resident Sign in with Google ID tokens */
  GOOGLE_OAUTH_CLIENT_ID: z.string().optional().default(''),

  S3_BUCKET: z.string().optional().default(''),
  S3_REGION: z.string().optional().default('ap-south-1'),
  S3_ACCESS_KEY: z.string().optional().default(''),
  S3_SECRET_KEY: z.string().optional().default(''),
  S3_ENDPOINT: z.string().optional().default(''),
  S3_FORCE_PATH_STYLE: z
    .string()
    .optional()
    .transform((v) => v === 'true' || v === '1'),

  PAYMENT_PROVIDER: z.string().default('stub'),
  PAYMENT_PROVIDER_KEY: z.string().optional().default(''),
  PAYMENT_PROVIDER_SECRET: z.string().optional().default(''),
  PAYMENT_WEBHOOK_SECRET: z.string().optional().default(''),

  KYC_PROVIDER: z.string().default('stub'),
  KYC_PROVIDER_KEY: z.string().optional().default(''),

  ESIGN_PROVIDER: z.string().default('stub'),
  ESIGN_PROVIDER_KEY: z.string().optional().default(''),

  WHATSAPP_PROVIDER: z.string().default('stub'),
  WHATSAPP_API_KEY: z.string().optional().default(''),
  WHATSAPP_SOURCE_NUMBER: z.string().optional().default(''),
  WHATSAPP_APP_NAME: z.string().optional().default('ApnaSpace'),

  SMS_PROVIDER: z.string().default('stub'),
  SMS_API_KEY: z.string().optional().default(''),
  SMS_SENDER_ID: z.string().optional().default('APNSPC'),
  SMS_DLT_TEMPLATE_ID: z.string().optional().default(''),

  EMAIL_PROVIDER: z.string().default('stub'),
  SMTP_URL: z.string().optional().default(''),
  EMAIL_FROM: z.string().optional().default('noreply@apnaspace.com'),
  RESEND_API_KEY: z.string().optional().default(''),

  PHONEPE_MERCHANT_ID: z.string().optional().default(''),
  PHONEPE_SALT_KEY: z.string().optional().default(''),
  PHONEPE_SALT_INDEX: z.string().optional().default('1'),
  RAZORPAY_ROUTE_ACCOUNT_ID: z.string().optional().default(''),

  KYC_PROVIDER_SECRET: z.string().optional().default(''),
  DIGILOCKER_BASE_URL: z.string().optional().default('https://dg-sandbox.setu.co'),
  DIGILOCKER_REDIRECT_URI: z.string().optional().default(''),

  ESIGN_API_SECRET: z.string().optional().default(''),
  ESIGN_BASE_URL: z.string().optional().default('https://api.digio.in'),

  SENTRY_DSN: z.string().optional().default(''),
  VAPID_PUBLIC_KEY: z.string().optional().default(''),
  LOG_LEVEL: z.string().default('info'),
}).superRefine((data, ctx) => {
  if (data.NODE_ENV === 'production') {
    if (data.OTP_DEV_BYPASS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['OTP_DEV_BYPASS'],
        message: 'OTP_DEV_BYPASS must NEVER be enabled in production environments',
      });
    }
    if (data.DEMO_MODE) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['DEMO_MODE'],
        message: 'DEMO_MODE must be disabled in production environments',
      });
    }

    const insecureSecrets = [
      'change-me-access-secret-min-32-chars-long',
      'change-me-refresh-secret-min-32-chars-long',
      'ci-access-secret-min-32-characters',
      'ci-refresh-secret-min-32-characters',
    ];

    if (insecureSecrets.includes(data.JWT_SECRET.toLowerCase())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_SECRET'],
        message: 'JWT_SECRET must not use default or placeholder values in production',
      });
    }

    if (insecureSecrets.includes(data.JWT_REFRESH_SECRET.toLowerCase())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_REFRESH_SECRET'],
        message: 'JWT_REFRESH_SECRET must not use default or placeholder values in production',
      });
    }
  }
});

export type AppEnv = z.infer<typeof envSchema>;

let cached: AppEnv | undefined;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  cached = parsed.data;
  return parsed.data;
}

export function getEnv(): AppEnv {
  if (!cached) {
    return loadEnv();
  }
  return cached;
}

export function getAppUrl(env: AppEnv = getEnv()): string {
  const configured = env.APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  const firstOrigin = env.WEB_ORIGIN.split(',')
    .map((o) => o.trim())
    .find(Boolean);
  return (firstOrigin || 'http://localhost:3000').replace(/\/+$/, '');
}

export const FEATURE_KEYS = [
  'kyc_enabled',
  'esign_enabled',
  'online_payment_enabled',
  'whatsapp_enabled',
  'mess_enabled',
  'inventory_enabled',
  'marketplace_enabled',
  'online_checkout_enabled',
] as const;

export type FeatureKey = (typeof FEATURE_KEYS)[number];

export const ROLE_PERMISSIONS: Record<string, readonly string[]> = {
  PLATFORM_SUPER_ADMIN: ['*'],
  PG_OWNER: [
    'dashboard.read',
    'properties.manage',
    'residents.read',
    'residents.invite',
    'beds.allocate',
    'billing.manage',
    'payments.read',
    'complaints.manage',
    'notices.manage',
    'reports.read',
    'settings.manage',
    'checkin.manage',
    'checkout.manage',
  ],
  PG_MANAGER: [
    'dashboard.read',
    'properties.read',
    'properties.manage',
    'residents.read',
    'residents.invite',
    'beds.allocate',
    'billing.manage',
    'payments.read',
    'complaints.manage',
    'notices.manage',
    'checkin.manage',
    'checkout.manage',
  ],
  PG_STAFF: [
    'dashboard.read',
    'properties.read',
    'residents.read',
    'complaints.manage',
    'notices.read',
  ],
  RESIDENT: [
    'resident.self',
    'payments.self',
    'complaints.self',
    'notices.self',
    'checkout.request',
  ],
};

export function hasPermission(role: string, permission: string): boolean {
  const grants = ROLE_PERMISSIONS[role];
  if (!grants) return false;
  return grants.includes('*') || grants.includes(permission);
}
