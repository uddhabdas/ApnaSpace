const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const PORT = 55432;
const envFile = path.join(__dirname, '.generated-env.json');

module.exports = async function globalSetup() {
  const embedded = await import('embedded-postgres');
  const EmbeddedPostgres = embedded.default;
  process.env.REDIS_MOCK = process.env.REDIS_MOCK ?? 'true';
  process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-access-secret-min-32-characters';
  process.env.JWT_REFRESH_SECRET =
    process.env.JWT_REFRESH_SECRET ?? 'test-refresh-secret-min-32-characters';
  process.env.OTP_DEV_BYPASS = process.env.OTP_DEV_BYPASS ?? 'true';
  process.env.NODE_ENV = process.env.NODE_ENV ?? 'test';

  let databaseUrl = process.env.DATABASE_URL;
  if (process.env.USE_EXTERNAL_TEST_DB !== 'true') {
    const databaseDir = path.join(__dirname, '..', '.pg-test');
    const pg = new EmbeddedPostgres({
      databaseDir,
      user: 'apnaspace',
      password: 'apnaspace',
      port: PORT,
      persistent: true,
      initdbFlags: ['--encoding=UTF8', '--locale=C'],
    });
    if (!fs.existsSync(path.join(databaseDir, 'PG_VERSION'))) {
      await pg.initialise();
    }
    await pg.start();
    try {
      await pg.createDatabase('apnaspace');
    } catch {
      // already exists
    }
    databaseUrl = `postgresql://apnaspace:apnaspace@127.0.0.1:${PORT}/apnaspace?schema=public`;
    global.__APNASPACE_PG__ = pg;
  }

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required for tests');
  }

  process.env.DATABASE_URL = databaseUrl;
  fs.writeFileSync(envFile, JSON.stringify({ DATABASE_URL: databaseUrl }));

  const root = path.resolve(__dirname, '../../..');
  const env = { ...process.env, DATABASE_URL: databaseUrl };

  // Persistent embedded Postgres can retain stale Phase 1–3 seed rows.
  // Reset the public schema so migrate + seed are deterministic every run.
  const { PrismaClient } = require('@prisma/client');
  const resetClient = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
  try {
    await resetClient.$executeRawUnsafe('DROP SCHEMA IF EXISTS public CASCADE');
    await resetClient.$executeRawUnsafe('CREATE SCHEMA public');
    await resetClient.$executeRawUnsafe('GRANT ALL ON SCHEMA public TO PUBLIC');
  } finally {
    await resetClient.$disconnect();
  }

  execSync('pnpm --filter @apnaspace/database exec prisma migrate deploy', {
    cwd: root,
    env,
    stdio: 'inherit',
  });
  execSync('pnpm --filter @apnaspace/database seed', { cwd: root, env, stdio: 'inherit' });
};
