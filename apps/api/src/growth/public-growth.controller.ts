import { Body, Controller, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { publicLeadSchema, reserveTokenSchema } from '@apnaspace/validation';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { LeadsService } from './leads.service';

@ApiTags('public-growth')
@Controller('public/pgs')
export class PublicGrowthController {
  constructor(private readonly leads: LeadsService) {}

  @Post(':slug/leads')
  async createLead(
    @Param('slug') slug: string,
    @Body(new ZodValidationPipe(publicLeadSchema)) body: unknown,
  ) {
    return this.leads.createPublicInquiry(slug, publicLeadSchema.parse(body));
  }

  @Post(':slug/token-reserve')
  async reserveToken(
    @Param('slug') slug: string,
    @Body(new ZodValidationPipe(reserveTokenSchema)) body: unknown,
  ) {
    return this.leads.reservePublicToken(slug, reserveTokenSchema.parse(body));
  }
}