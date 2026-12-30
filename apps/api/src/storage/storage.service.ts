import { createHash, createHmac, randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { getEnv } from '@apnaspace/config';

const ALLOWED_FOLDERS = new Set(['kyc', 'properties', 'logos', 'agreements', 'general']);
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

@Injectable()
export class StorageService {
  private readonly localRoot = path.resolve(process.cwd(), 'uploads');

  private isS3Configured(): boolean {
    const env = getEnv();
    return Boolean(env.S3_BUCKET && env.S3_ACCESS_KEY && env.S3_SECRET_KEY);
  }

  private sanitizeFolder(folder: string): string {
    const clean = folder.trim().toLowerCase();
    if (!ALLOWED_FOLDERS.has(clean)) {
      throw new BadRequestException(`Invalid storage folder: ${folder}`);
    }
    return clean;
  }

  private sanitizeFilename(filename: string): string {
    const base = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, '_');
    return `${randomUUID()}-${base || 'file'}`;
  }

  async createPresignedUpload(params: {
    tenantId: string;
    folder: string;
    filename: string;
    contentType: string;
  }) {
    if (!ALLOWED_MIME_TYPES.has(params.contentType)) {
      throw new BadRequestException(`Unsupported contentType: ${params.contentType}`);
    }

    const folder = this.sanitizeFolder(params.folder);
    const safeName = this.sanitizeFilename(params.filename);
    const key = `${params.tenantId}/${folder}/${safeName}`;

    if (this.isS3Configured()) {
      const uploadUrl = this.signS3PutUrl(key, params.contentType, 300);
      const env = getEnv();
      const basePublic = env.S3_ENDPOINT
        ? `${env.S3_ENDPOINT.replace(/\/+$/, '')}/${env.S3_BUCKET}`
        : `https://${env.S3_BUCKET}.s3.${env.S3_REGION}.amazonaws.com`;
      return {
        mode: 's3' as const,
        key,
        uploadUrl,
        publicUrl: `${basePublic}/${key}`,
      };
    }

    const env = getEnv();
    const apiBase = env.API_PUBLIC_URL.replace(/\/+$/, '');
    const localRel = `${folder}/${params.tenantId}_${safeName}`;
    return {
      mode: 'local' as const,
      key: localRel,
      uploadUrl: `${apiBase}/storage/local/${localRel}`,
      publicUrl: `${apiBase}/storage/local/${localRel}`,
    };
  }

  async saveLocalFile(folder: string, filename: string, buffer: Buffer): Promise<void> {
    if (buffer.length > 5 * 1024 * 1024) {
      throw new BadRequestException('File exceeds 5MB limit');
    }
    const cleanFolder = this.sanitizeFolder(folder);
    const cleanName = path.basename(filename);
    if (!cleanName || cleanName !== filename) {
      throw new BadRequestException('Invalid filename');
    }
    const dir = path.join(this.localRoot, cleanFolder);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, cleanName), buffer);
  }

  async readLocalFile(folder: string, filename: string): Promise<Buffer> {
    const cleanFolder = this.sanitizeFolder(folder);
    const cleanName = path.basename(filename);
    if (!cleanName || cleanName !== filename) {
      throw new BadRequestException('Invalid filename');
    }
    const fullPath = path.join(this.localRoot, cleanFolder, cleanName);
    try {
      return await fs.readFile(fullPath);
    } catch {
      throw new NotFoundException('File not found');
    }
  }

  private signS3PutUrl(key: string, contentType: string, expiresInSeconds: number): string {
    const env = getEnv();
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const region = env.S3_REGION || 'ap-south-1';
    const service = 's3';

    const host = env.S3_ENDPOINT
      ? new URL(env.S3_ENDPOINT).host
      : `${env.S3_BUCKET}.s3.${region}.amazonaws.com`;
    const canonicalUri = env.S3_ENDPOINT ? `/${env.S3_BUCKET}/${key}` : `/${key}`;
    const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;

    const queryParams = new URLSearchParams({
      'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
      'X-Amz-Credential': `${env.S3_ACCESS_KEY}/${credentialScope}`,
      'X-Amz-Date': amzDate,
      'X-Amz-Expires': String(expiresInSeconds),
      'X-Amz-SignedHeaders': 'content-type;host',
    });
    queryParams.sort();

    const canonicalHeaders = `content-type:${contentType}\nhost:${host}\n`;
    const canonicalRequest = [
      'PUT',
      canonicalUri,
      queryParams.toString(),
      canonicalHeaders,
      'content-type;host',
      'UNSIGNED-PAYLOAD',
    ].join('\n');

    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      credentialScope,
      createHash('sha256').update(canonicalRequest).digest('hex'),
    ].join('\n');

    const kDate = createHmac('sha256', `AWS4${env.S3_SECRET_KEY}`).update(dateStamp).digest();
    const kRegion = createHmac('sha256', kDate).update(region).digest();
    const kService = createHmac('sha256', kRegion).update(service).digest();
    const kSigning = createHmac('sha256', kService).update('aws4_request').digest();
    const signature = createHmac('sha256', kSigning).update(stringToSign).digest('hex');

    const base = env.S3_ENDPOINT
      ? `${env.S3_ENDPOINT.replace(/\/+$/, '')}/${env.S3_BUCKET}/${key}`
      : `https://${host}/${key}`;
    return `${base}?${queryParams.toString()}&X-Amz-Signature=${signature}`;
  }
}
