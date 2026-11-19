import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  notificationListQuerySchema,
  updateNotificationSettingsSchema,
  sendDirectNotificationSchema,
} from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { TenantContext } from '../tenant/tenant-context';
import { NotificationsService } from './notifications.service';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get('notifications')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  list(@Query(new ZodValidationPipe(notificationListQuerySchema)) query: unknown) {
    return this.notifications.listNotifications(notificationListQuerySchema.parse(query));
  }

  @Get('notifications/settings')
  @Roles('PG_OWNER', 'PG_MANAGER')
  getSettings() {
    return this.notifications.getSettings();
  }

  @Put('notifications/settings')
  @Roles('PG_OWNER')
  updateSettings(
    @Body(new ZodValidationPipe(updateNotificationSettingsSchema)) body: unknown,
  ) {
    return this.notifications.updateSettings(
      updateNotificationSettingsSchema.parse(body),
    );
  }

  @Post('notifications/send')
  @HttpCode(201)
  @Roles('PG_OWNER', 'PG_MANAGER')
  async sendDirect(
    @Body(new ZodValidationPipe(sendDirectNotificationSchema)) body: unknown,
  ) {
    const data = sendDirectNotificationSchema.parse(body);
    const tenantId = TenantContext.requireTenantId();

    const recipient = data.recipient || data.recipientPhone || data.recipientEmail || '';
    const isEmail = data.channel === 'EMAIL' || !!data.recipientEmail || recipient.includes('@');
    const result: any = await this.notifications.dispatch({
      tenantId,
      residentId: data.residentId,
      type: data.type || 'DIRECT_MESSAGE',
      channel: data.channel as any,
      recipient,
      recipientPhone: !isEmail ? (data.recipientPhone || recipient) : undefined,
      recipientEmail: isEmail ? (data.recipientEmail || recipient) : undefined,
      customSubject: data.subject,
      customBody: data.body,
    });
    if (result && result.failureReason && !result.errorReason) {
      result.errorReason = result.failureReason;
    }
    return result;
  }

  @Post('notifications/reminders/run')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER')
  runReminders() {
    const tenantId = TenantContext.requireTenantId();
    return this.notifications.runScheduledReminders(tenantId);
  }

  @Get('notifications/:id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  get(@Param('id') id: string) {
    return this.notifications.getNotification(id);
  }

  @Get('resident/notifications')
  @Roles('RESIDENT')
  myNotifications(
    @Req() req: Request,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.notifications.getMyNotifications(req.user!.id, {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }
}
