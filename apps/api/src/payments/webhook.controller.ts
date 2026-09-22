import {
  Controller,
  HttpCode,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { WebhookService } from './webhook.service';

@ApiTags('payments/webhooks')
@Controller()
export class WebhookController {
  constructor(private readonly webhook: WebhookService) {}

  @Post('payments/webhooks/:provider')
  @HttpCode(200)
  handleWebhook(
    @Param('provider') provider: string,
    @Req() req: Request,
  ) {
    const rawBody = JSON.stringify(req.body);
    return this.webhook.handleWebhook(
      provider,
      req.headers as Record<string, string | string[] | undefined>,
      rawBody,
      req.body as Record<string, unknown>,
    );
  }
}
