import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { ConfirmDocumentUploadInput, PresignDocumentUploadInput } from '@apnaspace/validation';
import { PrismaService } from '../prisma/prisma.service';
import { ObjectStorageService } from '../storage/object-storage.service';
import { TenantContext } from '../tenant/tenant-context';

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: ObjectStorageService,
  ) {}

  async presignUpload(userId: string, input: PresignDocumentUploadInput) {
    if (!this.storage.isConfigured()) {
      throw new BadRequestException('Document storage is not configured on this deployment');
    }
    const resident = await this.requireOwnResident(userId);
    const key = this.storage.buildKey({
      tenantId: resident.tenantId,
      folder: `resident-documents/${input.kind}`,
      fileName: input.fileName,
    });
    const uploadUrl = await this.storage.presignedUpload(key, input.contentType);
    return {
      success: true,
      data: { storageKey: key, uploadUrl, expiresInSeconds: 900 },
    };
  }

  async confirmUpload(userId: string, input: ConfirmDocumentUploadInput) {
    const resident = await this.requireOwnResident(userId);
    if (!input.storageKey.startsWith(`${resident.tenantId}/`)) {
      throw new BadRequestException('Invalid storage key for tenant');
    }
    const doc = await this.prisma.db.residentDocument.create({
      data: {
        tenantId: resident.tenantId,
        residentId: resident.id,
        kind: input.kind,
        storageKey: input.storageKey,
      },
    });
    return { success: true, data: doc };
  }

  async listForUser(userId: string) {
    const resident = await this.requireOwnResident(userId);
    return this.listForResident(resident.id);
  }

  async listForResident(residentId: string) {
    const docs = await this.prisma.db.residentDocument.findMany({
      where: { residentId },
      orderBy: { createdAt: 'desc' },
    });
    const withUrls = await Promise.all(
      docs.map(async (d) => {
        let downloadUrl: string | undefined;
        if (this.storage.isConfigured()) {
          try {
            downloadUrl = await this.storage.presignedDownload(d.storageKey);
          } catch {
            downloadUrl = undefined;
          }
        }
        return { ...d, downloadUrl };
      }),
    );
    return { success: true, data: withUrls };
  }

  private async requireOwnResident(userId: string) {
    const resident = await this.prisma.db.resident.findFirst({ where: { userId } });
    if (!resident) throw new NotFoundException('Resident profile not found');
    return resident;
  }
}