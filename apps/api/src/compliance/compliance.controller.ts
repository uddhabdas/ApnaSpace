import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  confirmDocumentUploadSchema,
  presignDocumentUploadSchema,
} from '@apnaspace/validation';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AgreementsService } from './agreements.service';
import { DocumentsService } from './documents.service';
import { PoliceVerificationService } from './police-verification.service';

@ApiTags('compliance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class ComplianceController {
  constructor(
    private readonly documents: DocumentsService,
    private readonly police: PoliceVerificationService,
    private readonly agreements: AgreementsService,
  ) {}

  @Post('residents/me/documents/presign-upload')
  @HttpCode(200)
  @Roles('RESIDENT')
  presign(@Req() req: Request, @Body(new ZodValidationPipe(presignDocumentUploadSchema)) body: unknown) {
    return this.documents.presignUpload(req.user!.id, presignDocumentUploadSchema.parse(body));
  }

  @Post('residents/me/documents/confirm')
  @HttpCode(201)
  @Roles('RESIDENT')
  confirm(@Req() req: Request, @Body(new ZodValidationPipe(confirmDocumentUploadSchema)) body: unknown) {
    return this.documents.confirmUpload(req.user!.id, confirmDocumentUploadSchema.parse(body));
  }

  @Get('residents/me/documents')
  @Roles('RESIDENT')
  listMyDocs(@Req() req: Request) {
    return this.documents.listForUser(req.user!.id);
  }

  @Get('residents/:id/documents')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  listDocs(@Param('id') id: string) {
    return this.documents.listForResident(id);
  }

  @Get('residents/:id/compliance/police-verification')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  policeExport(
    @Param('id') id: string,
    @Query('format') format?: string,
  ) {
    const f = format === 'html' ? 'html' : 'json';
    return this.police.exportForResident(id, f);
  }

  @Post('stays/:stayId/agreements/generate')
  @HttpCode(201)
  @Roles('PG_OWNER', 'PG_MANAGER')
  generateAgreement(@Param('stayId') stayId: string) {
    return this.agreements.generateForStay(stayId);
  }

  @Post('agreements/:id/esign/start')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER', 'RESIDENT')
  startEsign(@Param('id') id: string) {
    return this.agreements.startEsign(id);
  }
}