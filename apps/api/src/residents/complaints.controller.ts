import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  complaintListQuerySchema,
  createComplaintCommentSchema,
  updateComplaintSchema,
} from '@apnaspace/validation';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ComplaintsService } from './complaints.service';

@ApiTags('complaints')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('complaints')
export class ComplaintsController {
  constructor(private readonly complaints: ComplaintsService) {}

  @Get()
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  list(@Query(new ZodValidationPipe(complaintListQuerySchema)) query: unknown) {
    return this.complaints.listForTenant(complaintListQuerySchema.parse(query));
  }

  @Get('assignees')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  assignees() {
    return this.complaints.listAssignees();
  }

  @Get(':id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  get(@Param('id') id: string) {
    return this.complaints.getForTenant(id);
  }

  @Patch(':id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateComplaintSchema)) body: unknown,
  ) {
    return this.complaints.updateForTenant(id, updateComplaintSchema.parse(body));
  }

  @Post(':id/comments')
  @HttpCode(201)
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  addComment(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(createComplaintCommentSchema)) body: unknown,
  ) {
    return this.complaints.addStaffComment(
      req.user!.id,
      id,
      createComplaintCommentSchema.parse(body),
    );
  }
}