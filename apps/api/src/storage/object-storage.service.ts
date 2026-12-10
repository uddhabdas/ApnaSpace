import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { getEnv } from '@apnaspace/config';
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class ObjectStorageService {
  private client: S3Client | null = null;

  isConfigured(): boolean {
    const env = getEnv();
    return Boolean(env.S3_BUCKET?.trim() && env.S3_ACCESS_KEY?.trim() && env.S3_SECRET_KEY?.trim());
  }

  private getClient(): S3Client {
    if (this.client) return this.client;
    const env = getEnv();
    this.client = new S3Client({
      region: env.S3_REGION,
      endpoint: env.S3_ENDPOINT?.trim() || undefined,
      forcePathStyle: env.S3_FORCE_PATH_STYLE,
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY,
        secretAccessKey: env.S3_SECRET_KEY,
      },
    });
    return this.client;
  }

  buildKey(params: { tenantId: string; folder: string; fileName: string }): string {
    const safe = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return `${params.tenantId}/${params.folder}/${randomUUID()}-${safe}`;
  }

  async presignedUpload(key: string, contentType: string, expiresSec = 900): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error('Object storage is not configured (S3_* env vars)');
    }
    const env = getEnv();
    const command = new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      ContentType: contentType,
    });
    return getSignedUrl(this.getClient(), command, { expiresIn: expiresSec });
  }

  async presignedDownload(key: string, expiresSec = 900): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error('Object storage is not configured');
    }
    const env = getEnv();
    const command = new GetObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
    });
    return getSignedUrl(this.getClient(), command, { expiresIn: expiresSec });
  }

  async putTextObject(key: string, body: string, contentType: string): Promise<void> {
    if (!this.isConfigured()) {
      throw new Error('Object storage is not configured');
    }
    const env = getEnv();
    await this.getClient().send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }
}