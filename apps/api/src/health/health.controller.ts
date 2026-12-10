import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { HealthService } from './health.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  live() {
    return { success: true, data: { status: 'ok' } };
  }

  @Get('ready')
  async ready(@Res({ passthrough: true }) res: Response) {
    const checks = await this.health.check();
    const queueOk =
      !checks.bullmq ||
      checks.bullmq.notificationsWaiting < 5000;
    const ready = checks.postgres && checks.redis && queueOk;
    if (!ready) {
      res.status(HttpStatus.SERVICE_UNAVAILABLE);
    }
    return {
      success: ready,
      data: {
        status: ready ? 'ready' : 'degraded',
        checks,
      },
    };
  }
}

