import 'reflect-metadata';
import { config as loadDotenv } from 'dotenv';
import { resolve } from 'node:path';
import { json, urlencoded } from 'express';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { loadEnv } from '@apnaspace/config';
import { AppModule } from './app.module';
import { Logger } from 'nestjs-pino';

async function bootstrap() {
  loadDotenv({ path: resolve(__dirname, '../../../.env') });
  const env = loadEnv();

  if (env.SENTRY_DSN) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Sentry = require('@sentry/node');
      Sentry.init({
        dsn: env.SENTRY_DSN,
        environment: env.NODE_ENV,
        tracesSampleRate: env.NODE_ENV === 'production' ? 0.1 : 1,
      });
    } catch {
      // Optional dependency — skip when @sentry/node is not installed
    }
  }

  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(cookieParser());
  app.use(json({ limit: '1mb' }));
  app.use(urlencoded({ extended: true, limit: '1mb' }));

  const allowedOrigins = env.WEB_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      // Allow requests with no origin (e.g. mobile apps, server-to-server, health probes)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      // Allow localhost and local tenant subdomains in development and testing
      try {
        const url = new URL(origin);
        const localDomain = env.TENANT_LOCAL_DOMAIN;
        if (
          env.NODE_ENV !== 'production' &&
          (url.hostname === localDomain ||
            url.hostname.endsWith(`.${localDomain}`) ||
            url.hostname === '127.0.0.1')
        ) {
          return callback(null, true);
        }
      } catch {
        // invalid URL
      }
      return callback(null, false);
    },
    credentials: true,
  });

  app.setGlobalPrefix('');
  app.enableShutdownHooks();

  if (env.NODE_ENV !== 'production' || process.env.ENABLE_SWAGGER === 'true') {
    const swagger = new DocumentBuilder()
      .setTitle('ApnaSpace API')
      .setDescription('Multi-tenant PG management API')
      .setVersion('0.1.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swagger));
  }

  await app.listen(env.PORT, '0.0.0.0');
}

void bootstrap();

