import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { TenantContext } from '../tenant/tenant-context';
import { StorageService } from './storage.service';

const presignSchema = z.object({
  folder: z.enum(['kyc', 'properties', 'logos', 'agreements', 'general']).default('general'),
  filename: z.string().min(1).max(200),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
});

@ApiTags('storage')
@Controller('storage')
export class StorageController {
  constructor(private readonly storage: StorageService) {}

  @Post('presign-upload')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async presignUpload(
    @Req() req: Request,
    @Body(new ZodValidationPipe(presignSchema)) body: z.infer<typeof presignSchema>,
  ) {
    const tenantId = TenantContext.get()?.tenantId ?? req.user?.tenantId ?? 'public';
    const data = await this.storage.createPresignedUpload({
      tenantId,
      folder: body.folder,
      filename: body.filename,
      contentType: body.contentType,
    });
    return { success: true, data };
  }

  @Put('local/:folder/:filename')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async uploadLocal(
    @Param('folder') folder: string,
    @Param('filename') filename: string,
    @Req() req: Request,
  ) {
    let buffer: Buffer;
    if (Buffer.isBuffer(req.body)) {
      buffer = req.body;
    } else if (typeof (req.body as { base64?: string } | undefined)?.base64 === 'string') {
      buffer = Buffer.from((req.body as { base64: string }).base64, 'base64');
    } else {
      throw new BadRequestException('Expected raw binary or { base64 } payload');
    }
    await this.storage.saveLocalFile(folder, filename, buffer);
    return { success: true, key: `${folder}/${filename}` };
  }

  @Get('local/:folder/:filename')
  async getLocal(
    @Param('folder') folder: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    const buf = await this.storage.readLocalFile(folder, filename);
    const ext = filename.split('.').pop()?.toLowerCase();
    const mime =
      ext === 'pdf'
        ? 'application/pdf'
        : ext === 'png'
          ? 'image/png'
          : ext === 'webp'
            ? 'image/webp'
            : 'image/jpeg';
    res.setHeader('Content-Type', mime);
    res.send(buf);
  }
}
