export const APP_CONFIG = {
  appName: process.env.NEXT_PUBLIC_APP_NAME || 'ApnaSpace',
  tagline: 'Better PG Living',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@apnaspace.app',
  apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  apiTimeoutMs: Number(process.env.NEXT_PUBLIC_API_TIMEOUT_MS || 15000),
  locale: process.env.NEXT_PUBLIC_LOCALE || 'en-IN',
  currency: process.env.NEXT_PUBLIC_CURRENCY || 'INR',
  currencySymbol: '₹',
  pagination: {
    defaultLimit: 10,
    maxLimit: 100,
  },
  upload: {
    maxFileSizeBytes: 5 * 1024 * 1024, // 5MB
    acceptedTypes: 'image/jpeg,image/png,image/webp,application/pdf',
  },
} as const;
