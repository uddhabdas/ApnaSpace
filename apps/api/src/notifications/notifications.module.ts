import { Module, Global } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { NotificationRouterService } from './notification-router.service';
import {
  WHATSAPP_PROVIDER,
  SMS_PROVIDER,
  EMAIL_PROVIDER,
} from './provider/notification-provider.interface';
import {
  createEmailProvider,
  createSmsProvider,
  createWhatsAppProvider,
} from './create-notification-providers';

@Global()
@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [NotificationsController],
  providers: [
    {
      provide: WHATSAPP_PROVIDER,
      useFactory: () => createWhatsAppProvider(),
    },
    {
      provide: SMS_PROVIDER,
      useFactory: () => createSmsProvider(),
    },
    {
      provide: EMAIL_PROVIDER,
      useFactory: () => createEmailProvider(),
    },
    NotificationRouterService,
    NotificationsService,
  ],
  exports: [
    NotificationsService,
    NotificationRouterService,
    WHATSAPP_PROVIDER,
    SMS_PROVIDER,
    EMAIL_PROVIDER,
  ],
})
export class NotificationsModule {}
