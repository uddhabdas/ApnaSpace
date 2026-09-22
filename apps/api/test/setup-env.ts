process.env.NODE_ENV = process.env.NODE_ENV ?? 'test';
process.env.REDIS_URL = process.env.REDIS_URL ?? 'redis://localhost:6379';
process.env.REDIS_MOCK = process.env.REDIS_MOCK ?? 'true';
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const generated = require('./.generated-env.json') as { DATABASE_URL?: string };
  if (generated.DATABASE_URL) {
    process.env.DATABASE_URL = generated.DATABASE_URL;
  }
} catch {
  process.env.DATABASE_URL =
    process.env.DATABASE_URL ??
    'postgresql://apnaspace:apnaspace@127.0.0.1:55432/apnaspace?schema=public';
}
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-access-secret-min-32-characters';
process.env.JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET ?? 'test-refresh-secret-min-32-characters';
process.env.OTP_DEV_BYPASS = 'true';
process.env.WEB_ORIGIN = process.env.WEB_ORIGIN ?? 'http://localhost:3000';
