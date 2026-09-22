import 'reflect-metadata';
import cookieParser from 'cookie-parser';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { loadEnv } from '@apnaspace/config';
import { AppModule } from '../src/app.module';

export async function createTestApp(): Promise<INestApplication> {
  process.env.LOG_LEVEL = 'silent';
  loadEnv();
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  app.use(cookieParser());
  await app.init();
  return app;
}
